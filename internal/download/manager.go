package download

import (
	"fmt"
	"net/http"
	"os"
	"sync"
	"time"
)

type ProgressEvent struct {
	TaskID     string  `json:"task_id"`
	DoneBytes  int64   `json:"done_bytes"`
	TotalBytes int64   `json:"total_bytes"`
	Progress   float64 `json:"progress"`
	Status     string  `json:"status"`
	Speed      int64   `json:"speed"`
	ETA        int     `json:"eta"`
}

type Manager struct {
	mu             sync.Mutex
	tasks          []*Task
	maxParallel    int
	activeCount    int
	httpClient     *http.Client
	onProgress     func(ProgressEvent)
	onQueueChanged func([]Task)
	reqFns         map[string]DownloadFunc
}

func NewManager(maxParallel int, onProgress func(ProgressEvent), onQueueChanged func([]Task)) *Manager {
	return &Manager{
		maxParallel:    maxParallel,
		httpClient: &http.Client{
			Timeout: 0,
			Transport: &http.Transport{
				ResponseHeaderTimeout: 30 * time.Second,
			},
		},
		onProgress:     onProgress,
		onQueueChanged: onQueueChanged,
		reqFns:         make(map[string]DownloadFunc),
	}
}

func (m *Manager) RestoreQueue(tasks []Task) {
	m.mu.Lock()
	defer m.mu.Unlock()
	fmt.Printf("[queue] restoring %d tasks\n", len(tasks))
	for i := range tasks {
		t := tasks[i]
		if t.Status == StatusCompleted {
			continue
		}
		if t.Status == StatusActive || t.Status == StatusFailed {
			t.Status = StatusPending
		}
		tmpPath := t.TmpPath()
		if info, err := os.Stat(tmpPath); err == nil {
			t.DoneBytes = info.Size()
			fmt.Printf("[queue] %s: resumed from %d bytes (%s)\n", t.RomName, t.DoneBytes, tmpPath)
		} else {
			fmt.Printf("[queue] %s: no .part found at %s\n", t.RomName, tmpPath)
		}
		m.tasks = append(m.tasks, &t)
	}
	m.startNext()
}

func (m *Manager) RegisterServer(serverID string, fn DownloadFunc) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.reqFns[serverID] = fn
}

func (m *Manager) Enqueue(task *Task) {
	m.mu.Lock()
	defer m.mu.Unlock()
	task.Status = StatusPending
	m.tasks = append(m.tasks, task)
	m.startNext()
	m.persistLocked()
}

func (m *Manager) GetQueue() []Task {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := make([]Task, len(m.tasks))
	for i, t := range m.tasks {
		out[i] = *t
	}
	return out
}

func (m *Manager) Pause(taskID string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, t := range m.tasks {
		if t.ID == taskID && t.Status == StatusActive {
			t.Cancel()
			t.Status = StatusPaused
		}
	}
}

func (m *Manager) Resume(taskID string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, t := range m.tasks {
		if t.ID == taskID && t.Status == StatusPaused {
			t.Status = StatusPending
			t.ResetCancel()
		}
	}
	m.startNext()
}

func (m *Manager) Remove(taskID string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i, t := range m.tasks {
		if t.ID == taskID {
			if t.Status == StatusActive {
				t.Cancel()
			}
			os.Remove(t.TmpPath())
			m.tasks = append(m.tasks[:i], m.tasks[i+1:]...)
			m.persistLocked()
			return
		}
	}
}

func (m *Manager) startNext() {
	for m.activeCount < m.maxParallel {
		var next *Task
		for _, t := range m.tasks {
			if t.Status == StatusPending {
				next = t
				break
			}
		}
		if next == nil {
			return
		}
		next.Status = StatusActive
		m.activeCount++
		go m.run(next)
	}
}

func (m *Manager) run(task *Task) {
	fmt.Printf("[dl] starting %s (server=%s, offset=%d)\n", task.RomName, task.ServerID, task.DoneBytes)
	reqFn, ok := m.reqFns[task.ServerID]
	if !ok {
		fmt.Printf("[dl] server not registered: %s\n", task.ServerID)
		m.mu.Lock()
		task.Status = StatusFailed
		task.Error = "server not registered"
		m.activeCount--
		m.mu.Unlock()
		m.emitProgress(task)
		return
	}

	throttle := time.NewTicker(250 * time.Millisecond)
	defer throttle.Stop()

	lastBytes := task.DoneBytes
	lastTime := time.Now()

	err := Execute(task, reqFn, m.httpClient, func(done, total int64) {
		select {
		case <-throttle.C:
			now := time.Now()
			elapsed := now.Sub(lastTime).Seconds()
			if elapsed > 0 {
				byteDiff := done - lastBytes
				task.SpeedBps = int64(float64(byteDiff) / elapsed)
				if task.SpeedBps > 0 && total > done {
					task.ETASeconds = int(float64(total-done) / float64(task.SpeedBps))
				} else {
					task.ETASeconds = 0
				}
				lastBytes = done
				lastTime = now
			}
			m.emitProgress(task)
		default:
		}
	})

	m.mu.Lock()
	if err != nil {
		fmt.Printf("[dl] %s error: %v\n", task.RomName, err)
		if task.Status != StatusPaused {
			task.Status = StatusFailed
			task.Error = err.Error()
		}
	} else {
		fmt.Printf("[dl] %s completed\n", task.RomName)
		task.Status = StatusCompleted
	}
	m.activeCount--
	m.startNext()
	m.persistLocked()
	m.mu.Unlock()

	m.emitProgress(task)
}

func (m *Manager) persistLocked() {
	if m.onQueueChanged == nil {
		return
	}
	snap := make([]Task, len(m.tasks))
	for i, t := range m.tasks {
		snap[i] = *t
	}
	go m.onQueueChanged(snap)
}

func (m *Manager) emitProgress(task *Task) {
	if m.onProgress == nil {
		return
	}
	m.onProgress(ProgressEvent{
		TaskID:     task.ID,
		DoneBytes:  task.DoneBytes,
		TotalBytes: task.TotalBytes,
		Progress:   task.Progress(),
		Status:     string(task.Status),
		Speed:      task.SpeedBps,
		ETA:        task.ETASeconds,
	})
}

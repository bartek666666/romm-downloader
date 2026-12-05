package download

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"
)

type TaskStatus string

const (
	StatusPending    TaskStatus = "pending"
	StatusActive     TaskStatus = "active"
	StatusPaused     TaskStatus = "paused"
	StatusCompleted  TaskStatus = "completed"
	StatusFailed     TaskStatus = "failed"
)

type Task struct {
	ID         string     `json:"id"`
	RomID      int        `json:"rom_id"`
	RomName    string     `json:"rom_name"`
	FileName   string     `json:"file_name"`
	ServerID   string     `json:"server_id"`
	PlatformID int        `json:"platform_id"`
	TotalBytes int64      `json:"total_bytes"`
	DoneBytes  int64      `json:"done_bytes"`
	Status     TaskStatus `json:"status"`
	Error      string     `json:"error,omitempty"`
	DestDir    string     `json:"dest_dir"`

	cancelFn   context.CancelFunc `json:"-"`
	cancelMu   sync.Mutex         `json:"-"`
	cancelled  bool               `json:"-"`
	SpeedBps   int64              `json:"-"`
	ETASeconds int                `json:"-"`
}

func (t *Task) FilePath() string {
	return filepath.Join(t.DestDir, t.FileName)
}

func (t *Task) TmpPath() string {
	return t.FilePath() + ".part"
}

func (t *Task) Cancel() {
	t.cancelMu.Lock()
	defer t.cancelMu.Unlock()
	t.cancelled = true
	if t.cancelFn != nil {
		t.cancelFn()
	}
}

func (t *Task) IsCancelled() bool {
	t.cancelMu.Lock()
	defer t.cancelMu.Unlock()
	return t.cancelled
}

func (t *Task) SetCancelFunc(fn context.CancelFunc) {
	t.cancelMu.Lock()
	defer t.cancelMu.Unlock()
	t.cancelFn = fn
}

func (t *Task) ResetCancel() {
	t.cancelMu.Lock()
	defer t.cancelMu.Unlock()
	t.cancelled = false
	t.cancelFn = nil
}

func (t *Task) Progress() float64 {
	if t.TotalBytes <= 0 {
		return 0
	}
	return float64(t.DoneBytes) / float64(t.TotalBytes) * 100
}

type DownloadFunc func(romID int, fileName string, offset int64) (*http.Request, error)

func Execute(t *Task, reqFn DownloadFunc, httpClient *http.Client, speedLimit int64, onProgress func(done, total int64)) error {
	if err := os.MkdirAll(t.DestDir, 0755); err != nil {
		return fmt.Errorf("create dest dir: %w", err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	t.SetCancelFunc(cancel)
	defer cancel()

	var offset int64
	tmpPath := t.TmpPath()
	if info, err := os.Stat(tmpPath); err == nil {
		offset = info.Size()
	}

	doRequest := func(off int64) (*http.Response, error) {
		r, err := reqFn(t.RomID, t.FileName, off)
		if err != nil {
			return nil, err
		}
		return httpClient.Do(r.WithContext(ctx))
	}

	var resp *http.Response
	var err error
	if offset > 0 {
		resp, err = doRequest(offset)
		if err != nil {
			if t.IsCancelled() {
				return fmt.Errorf("cancelled")
			}
			offset = 0
		} else if resp.StatusCode != http.StatusPartialContent {
			resp.Body.Close()
			offset = 0
		}
	}
	if offset == 0 {
		resp, err = doRequest(0)
		if err != nil {
			if t.IsCancelled() {
				return fmt.Errorf("cancelled")
			}
			return fmt.Errorf("download request: %w", err)
		}
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusPartialContent {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("unexpected status %d: %s", resp.StatusCode, string(body))
	}

	flags := os.O_CREATE | os.O_WRONLY
	if resp.StatusCode == http.StatusPartialContent {
		flags |= os.O_APPEND
	} else {
		flags |= os.O_TRUNC
		offset = 0
	}

	f, err := os.OpenFile(tmpPath, flags, 0644)
	if err != nil {
		return fmt.Errorf("open file: %w", err)
	}
	closed := false
	defer func() {
		if !closed {
			f.Close()
		}
	}()

	t.DoneBytes = offset
	if resp.ContentLength > 0 && resp.StatusCode == http.StatusPartialContent {
		t.TotalBytes = offset + resp.ContentLength
	} else if resp.ContentLength > 0 {
		t.TotalBytes = resp.ContentLength
	}

	buf := make([]byte, 32*1024)
	var throttleStart time.Time
	var throttleBytes int64
	if speedLimit > 0 {
		throttleStart = time.Now()
	}
	for {
		if t.IsCancelled() {
			return fmt.Errorf("cancelled")
		}

		n, readErr := resp.Body.Read(buf)
		if n > 0 {
			if _, writeErr := f.Write(buf[:n]); writeErr != nil {
				return fmt.Errorf("write: %w", writeErr)
			}
			t.DoneBytes += int64(n)
			if onProgress != nil {
				onProgress(t.DoneBytes, t.TotalBytes)
			}
			if speedLimit > 0 {
				throttleBytes += int64(n)
				expected := time.Duration(float64(throttleBytes) / float64(speedLimit) * float64(time.Second))
				elapsed := time.Since(throttleStart)
				if expected > elapsed {
					time.Sleep(expected - elapsed)
				}
				if throttleBytes > 1024*1024 {
					throttleStart = time.Now()
					throttleBytes = 0
				}
			}
		}
		if readErr == io.EOF {
			break
		}
		if readErr != nil {
			return fmt.Errorf("read: %w", readErr)
		}
	}

	// Zamknij uchwyt PRZED rename — na Windows nie można zmienić nazwy
	// otwartego pliku (ERROR_SHARING_VIOLATION: "plik używany przez inny proces").
	if err := f.Close(); err != nil {
		return fmt.Errorf("close file: %w", err)
	}
	closed = true

	if err := os.Rename(tmpPath, t.FilePath()); err != nil {
		return fmt.Errorf("rename: %w", err)
	}

	return nil
}

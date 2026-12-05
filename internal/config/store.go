package config

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sync"

	"romm-downloader/internal/download"
	"romm-downloader/internal/romm"
)

type Config struct {
	Servers     []romm.Server `json:"servers"`
	DownloadDir string        `json:"download_dir"`
	MaxParallel int           `json:"max_parallel"`
	SpeedLimit  int64         `json:"speed_limit"`
	Language    string        `json:"language"` // "" = auto, "en", "pl"
}

type Store struct {
	mu        sync.RWMutex
	config    Config
	filePath  string
	queuePath string
}

func NewStore() (*Store, error) {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return nil, err
	}

	dir := filepath.Join(configDir, "romm-downloader")
	if err := os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}

	s := &Store{
		filePath:  filepath.Join(dir, "config.json"),
		queuePath: filepath.Join(dir, "queue.json"),
		config: Config{
			MaxParallel: 2,
		},
	}

	if err := s.load(); err != nil && !os.IsNotExist(err) {
		return nil, err
	}

	if s.config.DownloadDir == "" {
		home, _ := os.UserHomeDir()
		s.config.DownloadDir = filepath.Join(home, "Downloads", "ROMs")
	}

	return s, nil
}

func (s *Store) load() error {
	data, err := os.ReadFile(s.filePath)
	if err != nil {
		return err
	}
	return json.Unmarshal(data, &s.config)
}

func (s *Store) save() error {
	data, err := json.MarshalIndent(s.config, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.filePath, data, 0600)
}

func (s *Store) GetConfig() Config {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.config
}

func (s *Store) GetServers() []romm.Server {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]romm.Server, len(s.config.Servers))
	copy(out, s.config.Servers)
	return out
}

func (s *Store) AddServer(server romm.Server) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.config.Servers = append(s.config.Servers, server)
	return s.save()
}

func (s *Store) UpdateServer(server romm.Server) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, srv := range s.config.Servers {
		if srv.ID == server.ID {
			s.config.Servers[i] = server
			return s.save()
		}
	}
	return nil
}

func (s *Store) RemoveServer(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, srv := range s.config.Servers {
		if srv.ID == id {
			s.config.Servers = append(s.config.Servers[:i], s.config.Servers[i+1:]...)
			return s.save()
		}
	}
	return nil
}

func (s *Store) SetDownloadDir(dir string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.config.DownloadDir = dir
	return s.save()
}

func (s *Store) GetDownloadDir() string {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.config.DownloadDir
}

func (s *Store) SetSpeedLimit(bps int64) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.config.SpeedLimit = bps
	return s.save()
}

func (s *Store) GetSpeedLimit() int64 {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.config.SpeedLimit
}

func (s *Store) SetLanguage(lang string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.config.Language = lang
	return s.save()
}

func (s *Store) GetLanguage() string {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.config.Language
}

func (s *Store) SaveQueue(tasks []download.Task) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	data, err := json.MarshalIndent(tasks, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.queuePath, data, 0600)
}

func (s *Store) LoadQueue() ([]download.Task, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	data, err := os.ReadFile(s.queuePath)
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil
		}
		return nil, err
	}
	var tasks []download.Task
	if err := json.Unmarshal(data, &tasks); err != nil {
		return nil, err
	}
	return tasks, nil
}

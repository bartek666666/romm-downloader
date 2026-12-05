package main

import (
	"context"
	"encoding/base64"
	"fmt"
	"sort"
	"sync"

	"github.com/google/uuid"
	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"

	"romm-downloader/internal/config"
	"romm-downloader/internal/download"
	"romm-downloader/internal/romm"
	"romm-downloader/internal/tray"
)

type App struct {
	ctx     context.Context
	store   *config.Store
	manager *download.Manager
	clients map[string]*romm.Client
	uiLang  string // resolved UI language ("en" or "pl"), set by the frontend
}

func NewApp() *App {
	return &App{
		clients: make(map[string]*romm.Client),
	}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	store, err := config.NewStore()
	if err != nil {
		fmt.Println("config store error:", err)
		return
	}
	a.store = store

	a.manager = download.NewManager(store.GetConfig().MaxParallel,
		func(evt download.ProgressEvent) {
			wailsRuntime.EventsEmit(a.ctx, "download:progress", evt)
		},
		func(tasks []download.Task) {
			_ = store.SaveQueue(tasks)
		},
	)

	if limit := store.GetSpeedLimit(); limit > 0 {
		a.manager.SetSpeedLimit(limit)
	}

	for _, srv := range store.GetServers() {
		client := romm.NewClient(srv)
		a.clients[srv.ID] = client
		a.manager.RegisterServer(srv.ID, client.NewDownloadRequest)
	}

	if saved, err := store.LoadQueue(); err == nil && len(saved) > 0 {
		a.manager.RestoreQueue(saved)
	}
}

// --- Window control ---

func (a *App) ShowWindow() {
	wailsRuntime.Show(a.ctx)
}

func (a *App) QuitApp() {
	wailsRuntime.Quit(a.ctx)
}

// --- Servers ---

type ServerInfo struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	URL      string `json:"url"`
	Username string `json:"username"`
}

func (a *App) GetServers() []ServerInfo {
	servers := a.store.GetServers()
	out := make([]ServerInfo, len(servers))
	for i, s := range servers {
		out[i] = ServerInfo{ID: s.ID, Name: s.Name, URL: s.URL, Username: s.Username}
	}
	return out
}

func (a *App) AddServer(name, url, username, password string) (ServerInfo, error) {
	srv := romm.Server{
		ID:       uuid.New().String(),
		Name:     name,
		URL:      url,
		Username: username,
		Password: password,
	}

	client := romm.NewClient(srv)
	if err := client.Login(); err != nil {
		return ServerInfo{}, fmt.Errorf("connection failed: %w", err)
	}

	if err := a.store.AddServer(srv); err != nil {
		return ServerInfo{}, err
	}

	a.clients[srv.ID] = client
	a.manager.RegisterServer(srv.ID, client.NewDownloadRequest)

	return ServerInfo{ID: srv.ID, Name: srv.Name, URL: srv.URL, Username: srv.Username}, nil
}

func (a *App) RemoveServer(id string) error {
	delete(a.clients, id)
	return a.store.RemoveServer(id)
}

func (a *App) TestConnection(url, username, password string) error {
	srv := romm.Server{URL: url, Username: username, Password: password}
	client := romm.NewClient(srv)
	return client.Login()
}

// --- Platforms & ROMs ---

type PlatformInfo struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	Slug     string `json:"slug"`
	RomCount int    `json:"rom_count"`
}

func (a *App) GetPlatforms(serverID string) ([]PlatformInfo, error) {
	client, ok := a.clients[serverID]
	if !ok {
		return nil, fmt.Errorf("server not found")
	}

	platforms, err := client.GetPlatforms()
	if err != nil {
		return nil, err
	}

	sort.Slice(platforms, func(i, j int) bool {
		return platforms[i].Name < platforms[j].Name
	})

	out := make([]PlatformInfo, len(platforms))
	for i, p := range platforms {
		out[i] = PlatformInfo{ID: p.ID, Name: p.Name, Slug: p.Slug, RomCount: p.RomCount}
	}
	return out, nil
}

type RomInfo struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	FileName  string `json:"file_name"`
	SizeBytes int64  `json:"size_bytes"`
	Summary   string `json:"summary"`
	CoverPath string `json:"cover_path"`
}

type RomPage struct {
	Items  []RomInfo `json:"items"`
	Total  int       `json:"total"`
	Limit  int       `json:"limit"`
	Offset int       `json:"offset"`
}

func (a *App) GetRoms(serverID string, platformID int, limit int, offset int, search string) (*RomPage, error) {
	client, ok := a.clients[serverID]
	if !ok {
		return nil, fmt.Errorf("server not found")
	}

	if limit <= 0 {
		limit = 50
	}

	page, err := client.GetRoms(platformID, limit, offset, search)
	if err != nil {
		return nil, err
	}

	items := make([]RomInfo, len(page.Items))
	for i, r := range page.Items {
		cp := ""
		if r.PathCoverSmall != nil {
			cp = *r.PathCoverSmall
		}
		items[i] = RomInfo{
			ID:        r.ID,
			Name:      r.Name,
			FileName:  r.FsName,
			SizeBytes: r.FsSizeBytes,
			Summary:   r.Summary,
			CoverPath: cp,
		}
	}

	total := 0
	if page.Total != nil {
		total = *page.Total
	}

	return &RomPage{
		Items:  items,
		Total:  total,
		Limit:  page.Limit,
		Offset: page.Offset,
	}, nil
}

type RomDetailInfo struct {
	ID        int      `json:"id"`
	Name      string   `json:"name"`
	FileName  string   `json:"file_name"`
	SizeBytes int64    `json:"size_bytes"`
	Summary   string   `json:"summary"`
	CoverURL  string   `json:"cover_url"`
	Regions   []string `json:"regions"`
	Languages []string `json:"languages"`
	Tags      []string `json:"tags"`
}

func (a *App) GetRomDetail(serverID string, romID int) (*RomDetailInfo, error) {
	client, ok := a.clients[serverID]
	if !ok {
		return nil, fmt.Errorf("server not found")
	}

	detail, err := client.GetRomDetail(romID)
	if err != nil {
		return nil, err
	}

	coverPath := ""
	if detail.PathCoverLarge != nil && *detail.PathCoverLarge != "" {
		coverPath = *detail.PathCoverLarge
	} else if detail.PathCoverSmall != nil && *detail.PathCoverSmall != "" {
		coverPath = *detail.PathCoverSmall
	}

	coverURL := ""
	if coverPath != "" {
		data, ct, err := client.FetchCover(coverPath)
		if err == nil && len(data) > 0 {
			coverURL = "data:" + ct + ";base64," + base64.StdEncoding.EncodeToString(data)
		}
	}

	summary := ""
	if detail.Summary != nil {
		summary = *detail.Summary
	}

	return &RomDetailInfo{
		ID:        detail.ID,
		Name:      detail.Name,
		FileName:  detail.FsName,
		SizeBytes: detail.FsSizeBytes,
		Summary:   summary,
		CoverURL:  coverURL,
		Regions:   detail.Regions,
		Languages: detail.Languages,
		Tags:      detail.Tags,
	}, nil
}

func (a *App) GetCovers(serverID string, coverPaths []string) map[string]string {
	client, ok := a.clients[serverID]
	if !ok {
		return nil
	}
	result := make(map[string]string)
	var mu sync.Mutex
	var wg sync.WaitGroup
	sem := make(chan struct{}, 6)
	for _, p := range coverPaths {
		if p == "" {
			continue
		}
		wg.Add(1)
		go func(path string) {
			defer wg.Done()
			sem <- struct{}{}
			defer func() { <-sem }()
			data, ct, err := client.FetchCover(path)
			if err != nil || len(data) == 0 {
				return
			}
			dataURL := "data:" + ct + ";base64," + base64.StdEncoding.EncodeToString(data)
			mu.Lock()
			result[path] = dataURL
			mu.Unlock()
		}(p)
	}
	wg.Wait()
	return result
}

// --- Downloads ---

func (a *App) EnqueueDownload(serverID string, platformID, romID int, romName, fileName string, sizeBytes int64) string {
	taskID := uuid.New().String()
	task := &download.Task{
		ID:         taskID,
		RomID:      romID,
		RomName:    romName,
		FileName:   fileName,
		ServerID:   serverID,
		PlatformID: platformID,
		TotalBytes: sizeBytes,
		DestDir:    a.store.GetDownloadDir(),
	}
	a.manager.Enqueue(task)
	return taskID
}

func (a *App) GetQueue() []download.Task {
	return a.manager.GetQueue()
}

func (a *App) PauseDownload(taskID string) {
	a.manager.Pause(taskID)
}

func (a *App) ResumeDownload(taskID string) {
	a.manager.Resume(taskID)
}

func (a *App) RemoveDownload(taskID string) {
	a.manager.Remove(taskID)
}

// --- Settings ---

func (a *App) GetDownloadDir() string {
	return a.store.GetDownloadDir()
}

func (a *App) SetDownloadDir(dir string) error {
	return a.store.SetDownloadDir(dir)
}

func (a *App) SelectDownloadDir() (string, error) {
	dir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: a.dirDialogTitle(),
	})
	if err != nil {
		return "", err
	}
	if dir == "" {
		return a.store.GetDownloadDir(), nil
	}
	if err := a.store.SetDownloadDir(dir); err != nil {
		return "", err
	}
	return dir, nil
}

func (a *App) GetSpeedLimit() int64 {
	return a.store.GetSpeedLimit()
}

func (a *App) SetSpeedLimit(bps int64) error {
	if err := a.store.SetSpeedLimit(bps); err != nil {
		return err
	}
	a.manager.SetSpeedLimit(bps)
	return nil
}

// GetLanguage returns the saved language preference ("" = auto, "en", "pl").
func (a *App) GetLanguage() string {
	return a.store.GetLanguage()
}

func (a *App) SetLanguage(lang string) error {
	return a.store.SetLanguage(lang)
}

// SetUILanguage tells the backend which language the UI resolved to,
// so native parts (tray menu, dialogs) can follow it.
func (a *App) SetUILanguage(lang string) {
	a.uiLang = lang
	tray.SetLanguage(lang)
}

func (a *App) dirDialogTitle() string {
	if a.uiLang == "pl" {
		return "Wybierz katalog pobierania"
	}
	return "Select download directory"
}

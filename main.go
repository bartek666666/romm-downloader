package main

import (
	"context"
	"embed"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/linux"

	"romm-downloader/internal/icon"
	"romm-downloader/internal/tray"
)

//go:embed all:frontend/dist
var assets embed.FS

//go:embed build/appicon.png
var appIcon []byte

func main() {
	app := NewApp()

	go tray.Run(tray.Callbacks{
		OnShow: func() { app.ShowWindow() },
		OnQuit: func() { app.QuitApp() },
	})

	err := wails.Run(&options.App{
		Title:             "RomM Downloader",
		Width:             1024,
		Height:            768,
		HideWindowOnClose: true,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 27, G: 38, B: 54, A: 1},
		OnStartup: func(ctx context.Context) {
			icon.SetDefaultIcon(appIcon)
			app.startup(ctx)
		},
		Linux: &linux.Options{
			Icon:        appIcon,
			ProgramName: "romm-downloader",
		},
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}

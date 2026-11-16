package tray

import (
	_ "embed"

	"github.com/energye/systray"
)

//go:embed trayicon.png
var trayIconData []byte

type Callbacks struct {
	OnShow func()
	OnQuit func()
}

func Run(cb Callbacks) {
	systray.Run(func() {
		systray.SetIcon(trayIconData)
		systray.SetTitle("RomM Downloader")
		systray.SetTooltip("RomM Downloader")

		mShow := systray.AddMenuItem("Pokaż", "Pokaż okno")
		systray.AddSeparator()
		mQuit := systray.AddMenuItem("Zakończ", "Zamknij aplikację")

		mShow.Click(func() {
			if cb.OnShow != nil {
				cb.OnShow()
			}
		})
		mQuit.Click(func() {
			if cb.OnQuit != nil {
				cb.OnQuit()
			}
			systray.Quit()
		})
	}, nil)
}

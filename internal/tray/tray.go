package tray

import (
	_ "embed"
	"sync"

	"github.com/energye/systray"
)

//go:embed trayicon.png
var trayIconData []byte

type Callbacks struct {
	OnShow func()
	OnQuit func()
}

type labels struct{ show, showTip, quit, quitTip string }

var translations = map[string]labels{
	"en": {"Show", "Show window", "Quit", "Quit application"},
	"pl": {"Pokaż", "Pokaż okno", "Zakończ", "Zamknij aplikację"},
}

var (
	mu    sync.Mutex
	mShow *systray.MenuItem
	mQuit *systray.MenuItem
	lang  = "en"
)

func Run(cb Callbacks) {
	systray.Run(func() {
		systray.SetIcon(trayIconData)
		systray.SetTitle("RomM Downloader")
		systray.SetTooltip("RomM Downloader")

		mu.Lock()
		l := translations[lang]
		mShow = systray.AddMenuItem(l.show, l.showTip)
		systray.AddSeparator()
		mQuit = systray.AddMenuItem(l.quit, l.quitTip)
		mu.Unlock()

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

// SetLanguage switches the tray menu labels ("en" or "pl"). Safe to call
// before the tray is ready — the language is applied when menu items are created.
func SetLanguage(l string) {
	if _, ok := translations[l]; !ok {
		l = "en"
	}
	mu.Lock()
	defer mu.Unlock()
	lang = l
	if mShow == nil || mQuit == nil {
		return
	}
	t := translations[l]
	mShow.SetTitle(t.show)
	mShow.SetTooltip(t.showTip)
	mQuit.SetTitle(t.quit)
	mQuit.SetTooltip(t.quitTip)
}

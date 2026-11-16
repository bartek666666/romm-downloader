//go:build linux

package icon

/*
#cgo linux pkg-config: gtk+-3.0
#include <gtk/gtk.h>

void setDefaultIcon(const guchar *buf, gsize len) {
    GdkPixbufLoader *loader = gdk_pixbuf_loader_new();
    if (!loader) return;
    if (gdk_pixbuf_loader_write(loader, buf, len, NULL) && gdk_pixbuf_loader_close(loader, NULL)) {
        GdkPixbuf *pixbuf = gdk_pixbuf_loader_get_pixbuf(loader);
        if (pixbuf) {
            gtk_window_set_default_icon(pixbuf);
        }
    }
    g_object_unref(loader);
}
*/
import "C"

import "unsafe"

func SetDefaultIcon(data []byte) {
	if len(data) == 0 {
		return
	}
	C.setDefaultIcon((*C.guchar)(unsafe.Pointer(&data[0])), C.gsize(len(data)))
}

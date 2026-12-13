/* =========================================================
   LIVMORE — Windows 95-style desktop
   Window manager, file explorer, start menu and the
   registration application.

   The registration logic (initRegistrationForm) is the
   original submit script from the existing website, unchanged.
   ========================================================= */

(function () {
    "use strict";

    /* ---------- helpers ---------- */

    const $ = (sel, root) => (root || document).querySelector(sel);

    function el(tag, cls, html) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (html != null) n.innerHTML = html;
        return n;
    }

    function esc(s) {
        return String(s).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
    }

    const isSmall = () => window.innerWidth <= 700;
    const isCoarse = () => window.matchMedia("(pointer: coarse)").matches;

    /* ---------- pixel icons ---------- */

    const ICONS = {
        folder: {
            big: '<path fill="#000" d="M2 6h11l2 3h15v20H2z"/><path fill="#c0c000" d="M3 7h9l2 3h15v18H3z"/><path fill="#ffff00" d="M3 12h26v16H3z"/><path fill="#fff" d="M3 12h26v1H3zM3 12h1v16H3z"/><path fill="#808000" d="M3 27h26v1H3zM28 12h1v16h-1z"/>',
            small: '<path fill="#000" d="M1 3h5l1 1h8v10H1z"/><path fill="#c0c000" d="M2 4h4l1 1h7v8H2z"/><path fill="#ffff00" d="M2 6h12v7H2z"/><path fill="#fff" d="M2 6h12v1H2z"/>'
        },
        app: {
            big: '<path fill="#000" d="M5 2h16l6 6v22H5z"/><path fill="#fff" d="M6 3h14v6h6v20H6z"/><path fill="#c0c0c0" d="M20 3l6 6h-6z"/><path fill="#000080" d="M8 12h16v4H8z"/><path fill="#808080" d="M8 19h16v1H8zM8 22h10v1H8zM8 25h9v1H8z"/><path fill="#f00" d="M20 22h3v3h-3z"/><path fill="#0a0" d="M23 22h3v3h-3z"/><path fill="#00f" d="M20 25h3v3h-3z"/><path fill="#ff0" d="M23 25h3v3h-3z"/>',
            small: '<path fill="#000" d="M2 1h8l4 4v10H2z"/><path fill="#fff" d="M3 2h6v3h4v9H3z"/><path fill="#c0c0c0" d="M10 2l3 3h-3z"/><path fill="#000080" d="M4 6h8v2H4z"/><path fill="#808080" d="M4 10h8v1H4zM4 12h5v1H4z"/>'
        },
        image: {
            big: '<path fill="#000" d="M4 4h24v24H4z"/><path fill="#fff" d="M5 5h22v22H5z"/><path fill="#0ff" d="M7 7h18v11H7z"/><path fill="#008000" d="M7 14l5-4 5 5 3-2 5 4v3H7z"/><path fill="#ff0" d="M20 8h3v3h-3z"/><path fill="#808080" d="M7 21h18v1H7zM7 24h11v1H7z"/>',
            small: '<path fill="#000" d="M2 2h12v12H2z"/><path fill="#fff" d="M3 3h10v10H3z"/><path fill="#0ff" d="M4 4h8v5H4z"/><path fill="#080" d="M4 8l3-2 2 2 1-1 2 2v1H4z"/><path fill="#ff0" d="M10 4h2v2h-2z"/>'
        },
        recycle: {
            big: '<path fill="#000" d="M13 3h6v2h-6z"/><path fill="#000" d="M5 5h22v4H5z"/><path fill="#dfdfdf" d="M6 6h20v2H6z"/><path fill="#000" d="M7 9h18l-1.6 20H8.6z"/><path fill="#c0c0c0" d="M8 9h16l-1.5 19h-13z"/><path fill="#808080" d="M12 10h1v17h-1zM16 10h1v17h-1zM20 10h1v17h-1z"/>',
            small: '<path fill="#000" d="M6 1h4v1H6zM3 2h10v2H3zM4 4h8l-1 11H5z"/><path fill="#c0c0c0" d="M5 5h6l-.8 9H5.8z"/>'
        },
        logo: {
            big: '<path fill="#fff" d="M0 0h32v32H0z"/>',
            small: ""
        }
    };

    function icon(name, size) {
        size = size || 32;
        const set = ICONS[name] || ICONS.folder;
        const body = size <= 20 ? set.small : set.big;
        const vb = size <= 20 ? "0 0 16 16" : "0 0 32 32";
        return '<svg class="pxi" xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
            '" viewBox="' + vb + '" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' + body + "</svg>";
    }

    function flagIcon() {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="16" viewBox="0 0 18 16" shape-rendering="crispEdges" aria-hidden="true">' +
            '<path fill="#000" d="M1 2h16v13H1z"/><path fill="#f00" d="M2 3h7v5H2z"/><path fill="#0a0" d="M10 3h6v5h-6z"/><path fill="#00f" d="M2 9h7v5H2z"/><path fill="#ff0" d="M10 9h6v5h-6z"/></svg>';
    }

    function speakerIcon() {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">' +
            '<path fill="#000" d="M1 6h3l4-4v12l-4-4H1z"/><path fill="#c0c0c0" d="M2 7h2l3-3v8l-3-3H2z"/><path fill="#000" d="M10 6h1v4h-1zM12 4h1v8h-1z"/></svg>';
    }

    function glyph(name) {
        if (name === "min") {
            return '<svg width="8" height="8" viewBox="0 0 8 8"><rect x="0" y="5" width="6" height="2"/></svg>';
        }
        if (name === "max") {
            return '<svg width="9" height="9" viewBox="0 0 9 9"><path fill-rule="evenodd" d="M0 0h9v9H0zM1 2h7v6H1z"/></svg>';
        }
        if (name === "restore") {
            return '<svg width="9" height="9" viewBox="0 0 9 9"><path fill-rule="evenodd" d="M2 0h7v6H7v1H6V6H2zM3 1v2h5V1zM3 3v2h3V3z"/><path fill-rule="evenodd" d="M0 2h6v7H0zM1 4v4h4V4z"/></svg>';
        }
        if (name === "close") {
            let r = "";
            for (let i = 0; i < 7; i++) {
                r += '<rect x="' + i + '" y="' + i + '" width="2" height="1"/><rect x="' + (6 - i) + '" y="' + i + '" width="2" height="1"/>';
            }
            return '<svg width="8" height="7" viewBox="0 0 8 7">' + r + "</svg>";
        }
        if (name === "back") {
            return '<svg width="22" height="20" viewBox="0 0 22 20"><path d="M10 2L1 10l9 8v-5h11V7H10z"/></svg>';
        }
        if (name === "forward") {
            return '<svg width="22" height="20" viewBox="0 0 22 20"><path d="M12 2l9 8-9 8v-5H1V7h11z"/></svg>';
        }
        if (name === "up") {
            return '<svg width="22" height="20" viewBox="0 0 22 20"><path d="M11 1l9 9h-5v9H7v-9H2z"/></svg>';
        }
        if (name === "drop") {
            return '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 6h8l-4 4z" fill="#000"/></svg>';
        }
        return "";
    }

    /* ---------- the file system ---------- */

    const FS = {
        livmore: { id: "livmore", name: "LIVMORE", type: "folder", parent: null, children: ["lectures"] },
        lectures: { id: "lectures", name: "Lectures at Livmore", type: "folder", parent: "livmore", children: ["dec11"] },
        dec11: { id: "dec11", name: "11th December", type: "folder", parent: "lectures", children: ["register", "poster", "schedule"] },
        register: { id: "register", name: "Register for Lecture", type: "file", kind: "app", icon: "app", parent: "dec11", size: "24KB", info: "Application" },
        poster: { id: "poster", name: "Event Poster", type: "file", kind: "image", icon: "image", parent: "dec11", src: "assets/poster-event.jpg", size: "151KB", info: "JPEG Image", dims: "800 x 1000 pixels" },
        schedule: { id: "schedule", name: "Schedule", type: "file", kind: "image", icon: "image", parent: "dec11", src: "assets/poster-schedule.jpg", size: "140KB", info: "JPEG Image", dims: "800 x 1000 pixels" },
        recycle: { id: "recycle", name: "Recycle Bin", type: "folder", special: "recycle", parent: null, children: [] }
    };

    function pathOf(node) {
        if (node.special === "recycle") return "C:\\RECYCLED";
        const parts = [];
        let n = node;
        while (n) {
            parts.unshift(n.name);
            n = n.parent ? FS[n.parent] : null;
        }
        return "C:\\" + parts.join("\\");
    }

    function ancestors(node) {
        const list = [];
        let n = node;
        while (n) {
            list.unshift(n);
            n = n.parent ? FS[n.parent] : null;
        }
        return list;
    }

    /* ---------- elements ---------- */

    const desktop = $("#desktop");
    const winsLayer = $("#windows");
    const tasksEl = $("#tasks");
    const iconsEl = $("#icons");

    /* =====================================================
       MENUS
       ===================================================== */

    let openMenu = null; // { el, anchor, bar }

    function closeMenu() {
        if (openMenu) {
            openMenu.el.remove();
            if (openMenu.anchor.classList) openMenu.anchor.classList.remove("open");
            openMenu = null;
        }
    }

    function mnemonic(label) {
        const i = label.indexOf("&");
        if (i < 0) return esc(label);
        return esc(label.slice(0, i)) + "<u>" + esc(label.charAt(i + 1)) + "</u>" + esc(label.slice(i + 2));
    }

    function showMenu(anchor, items, bar, opts) {
        closeMenu();
        const menu = el("div", "menu");
        menu.setAttribute("role", "menu");
        items.forEach(function (it) {
            if (it.sep) {
                menu.appendChild(el("hr"));
                return;
            }
            const b = el("button", it.checked ? "checked" : "", mnemonic(it.label));
            b.type = "button";
            b.setAttribute("role", "menuitem");
            if (it.disabled) b.disabled = true;
            b.addEventListener("click", function () {
                closeMenu();
                if (it.action) it.action();
            });
            menu.appendChild(b);
        });
        document.body.appendChild(menu);
        const r = anchor.getBoundingClientRect();
        let left = r.left;
        let top = (opts && opts.above) ? r.top - menu.offsetHeight : r.bottom;
        if (left + menu.offsetWidth > window.innerWidth - 2) left = Math.max(2, window.innerWidth - menu.offsetWidth - 2);
        if (top + menu.offsetHeight > window.innerHeight - 2) top = Math.max(2, window.innerHeight - menu.offsetHeight - 2);
        menu.style.left = left + "px";
        menu.style.top = top + "px";
        if (anchor.classList) anchor.classList.add("open");
        openMenu = { el: menu, anchor: anchor, bar: bar || null };
    }

    function buildMenubar(menus) {
        const bar = el("div", "menubar");
        bar.setAttribute("role", "menubar");
        menus.forEach(function (m) {
            const b = el("button", "menubtn", mnemonic(m.label));
            b.type = "button";
            b.setAttribute("aria-haspopup", "true");
            function open() {
                showMenu(b, typeof m.items === "function" ? m.items() : m.items, bar);
            }
            b.addEventListener("pointerdown", function (e) {
                e.preventDefault();
                if (openMenu && openMenu.anchor === b) closeMenu();
                else open();
            });
            b.addEventListener("pointerenter", function () {
                if (openMenu && openMenu.bar === bar && openMenu.anchor !== b) open();
            });
            b.addEventListener("keydown", function (e) {
                if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                    e.preventDefault();
                    open();
                    const first = openMenu && openMenu.el.querySelector("button:not(:disabled)");
                    if (first) first.focus();
                }
            });
            bar.appendChild(b);
        });
        return bar;
    }

    document.addEventListener("pointerdown", function (e) {
        if (openMenu && !openMenu.el.contains(e.target) && !e.target.closest(".menubtn") && !e.target.closest(".addr")) {
            closeMenu();
        }
        if (startOpen && !e.target.closest("#startmenu") && !e.target.closest("#startbtn")) {
            toggleStart(false);
        }
    }, true);

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            closeMenu();
            toggleStart(false);
        }
    });

    /* =====================================================
       WINDOW MANAGER
       ===================================================== */

    const wins = new Map();
    let zTop = 10;
    let zDialog = 50000;
    let cascade = 0;
    let seq = 0;
    let activeWin = null;

    function removeHint() {
        const h = $(".hint");
        if (h) h.remove();
    }

    function createWindow(o) {
        const id = o.id || "w" + ++seq;
        const dialog = !!o.dialog;
        const resizable = o.resizable !== false && !dialog;

        const w = {
            id: id,
            kind: o.kind || "app",
            title: o.title,
            iconName: o.icon,
            el: null,
            task: null,
            minimized: false,
            maximized: false,
            autoMax: false,
            resizable: resizable,
            dialog: dialog,
            state: o.state || null,
            onClose: o.onClose || null,
            block: null
        };

        const node = el("div", "window" + (dialog ? " dialog" : ""));
        node.setAttribute("role", "dialog");
        node.setAttribute("aria-label", o.title);
        node.tabIndex = -1;
        w.el = node;

        const dw = desktop.clientWidth;
        const dh = desktop.clientHeight;
        const width = Math.min(o.w || 420, dw - 6);
        const height = Math.min(o.h || 300, dh - 6);
        let x;
        let y;
        if (o.center || dialog) {
            x = (dw - width) / 2;
            y = Math.max(4, (dh - height) / 2 - (dialog ? 20 : 0));
        } else {
            x = 56 + cascade * 26;
            y = 18 + cascade * 26;
            cascade = (cascade + 1) % 7;
        }
        x = Math.max(0, Math.min(x, dw - width));
        y = Math.max(0, Math.min(y, dh - height));
        node.style.left = Math.round(x) + "px";
        node.style.top = Math.round(y) + "px";
        node.style.width = Math.round(width) + "px";
        node.style.height = dialog && !o.h ? "auto" : Math.round(height) + "px";

        /* title bar */
        const tb = el("div", "titlebar");
        const ticon = el("span", "ticon", icon(o.icon || "app", 16));
        const ttext = el("span", "ttext");
        ttext.textContent = o.title;
        tb.appendChild(ticon);
        tb.appendChild(ttext);

        let btnMin = null;
        let btnMax = null;
        if (!dialog) {
            btnMin = el("button", "tbtn min", glyph("min"));
            btnMin.type = "button";
            btnMin.setAttribute("aria-label", "Minimize");
            tb.appendChild(btnMin);
            if (resizable) {
                btnMax = el("button", "tbtn max", glyph("max"));
                btnMax.type = "button";
                btnMax.setAttribute("aria-label", "Maximize");
                tb.appendChild(btnMax);
            }
        }
        const btnClose = el("button", "tbtn close", glyph("close"));
        btnClose.type = "button";
        btnClose.setAttribute("aria-label", "Close");
        tb.appendChild(btnClose);
        node.appendChild(tb);

        /* body */
        const body = el("div", "wbody");
        if (o.menus) body.appendChild(buildMenubar(o.menus));
        if (o.content) body.appendChild(o.content);
        node.appendChild(body);

        if (resizable) {
            const grip = el("div", "grip");
            node.appendChild(grip);
            enableResize(w, grip);
        }

        /* methods */
        w.setTitle = function (t) {
            w.title = t;
            ttext.textContent = t;
            node.setAttribute("aria-label", t);
            if (w.task) $(".t", w.task).textContent = t;
        };
        w.setIcon = function (name) {
            w.iconName = name;
            ticon.innerHTML = icon(name, 16);
            if (w.task) $(".ti", w.task).innerHTML = icon(name, 16);
        };
        w.setMaximized = function (on) {
            w.maximized = on;
            node.classList.toggle("maximized", on);
            if (btnMax) {
                btnMax.innerHTML = glyph(on ? "restore" : "max");
                btnMax.setAttribute("aria-label", on ? "Restore" : "Maximize");
            }
        };

        /* events */
        node.addEventListener("pointerdown", function () {
            focusWindow(w);
        }, true);

        if (btnMin) btnMin.addEventListener("click", function () { minimizeWindow(w); });
        if (btnMax) btnMax.addEventListener("click", function () { w.autoMax = false; w.setMaximized(!w.maximized); });
        btnClose.addEventListener("click", function () { closeWindow(w); });
        if (resizable) {
            tb.addEventListener("dblclick", function (e) {
                if (e.target.closest(".tbtn")) return;
                w.autoMax = false;
                w.setMaximized(!w.maximized);
            });
        }
        enableDrag(w, tb);

        winsLayer.appendChild(node);
        wins.set(id, w);

        /* modal block for dialogs */
        if (dialog) {
            w.block = el("div", "modalblock");
            document.body.appendChild(w.block);
        } else {
            const t = el("button", "task");
            t.type = "button";
            t.innerHTML = '<span class="ti">' + icon(o.icon || "app", 16) + '</span><span class="t"></span>';
            $(".t", t).textContent = o.title;
            t.title = o.title;
            t.addEventListener("click", function () {
                if (w.minimized) restoreWindow(w);
                else if (activeWin === w) minimizeWindow(w);
                else focusWindow(w);
            });
            tasksEl.appendChild(t);
            w.task = t;
        }

        if (isSmall() && resizable) {
            w.autoMax = true;
            w.setMaximized(true);
        }

        removeHint();
        focusWindow(w);
        return w;
    }

    function focusWindow(w) {
        if (!w || !wins.has(w.id)) return;
        if (w.minimized) {
            w.minimized = false;
            w.el.style.display = "";
        }
        if (w.dialog) {
            zDialog += 1;
            w.el.style.zIndex = zDialog;
        } else if (activeWin !== w || !w.el.style.zIndex) {
            zTop += 1;
            w.el.style.zIndex = zTop;
        }
        if (!w.dialog) activeWin = w;
        wins.forEach(function (o) {
            const on = o === w || (w.dialog && o === activeWin);
            o.el.classList.toggle("active", on);
            if (o.task) o.task.classList.toggle("active", o === activeWin && !o.minimized);
        });
        if (w.dialog) w.el.classList.add("active");
    }

    function topWindow() {
        let best = null;
        wins.forEach(function (w) {
            if (w.dialog || w.minimized) return;
            if (!best || Number(w.el.style.zIndex) > Number(best.el.style.zIndex)) best = w;
        });
        return best;
    }

    function restoreWindow(w) {
        w.minimized = false;
        w.el.style.display = "";
        focusWindow(w);
    }

    function minimizeWindow(w) {
        w.minimized = true;
        w.el.style.display = "none";
        w.el.classList.remove("active");
        if (activeWin === w) {
            activeWin = null;
            const next = topWindow();
            if (next) focusWindow(next);
        }
        wins.forEach(function (o) {
            if (o.task) o.task.classList.toggle("active", o === activeWin && !o.minimized);
        });
    }

    function closeWindow(w) {
        if (!wins.has(w.id)) return;
        closeMenu();
        if (w.onClose) w.onClose(w);
        w.el.remove();
        if (w.task) w.task.remove();
        if (w.block) w.block.remove();
        wins.delete(w.id);
        if (activeWin === w) {
            activeWin = null;
            const next = topWindow();
            if (next) focusWindow(next);
        }
        wins.forEach(function (o) {
            if (o.task) o.task.classList.toggle("active", o === activeWin && !o.minimized);
            if (!o.dialog) o.el.classList.toggle("active", o === activeWin);
        });
    }

    function enableDrag(w, handle) {
        handle.addEventListener("pointerdown", function (e) {
            if (e.button !== 0 || e.target.closest(".tbtn")) return;
            focusWindow(w);
            if (w.maximized) return;
            const startX = e.clientX;
            const startY = e.clientY;
            const ox = w.el.offsetLeft;
            const oy = w.el.offsetTop;
            try { handle.setPointerCapture(e.pointerId); } catch (_) {}
            function move(ev) {
                const dw = desktop.clientWidth;
                const dh = desktop.clientHeight;
                let nx = ox + ev.clientX - startX;
                let ny = oy + ev.clientY - startY;
                nx = Math.min(Math.max(nx, 90 - w.el.offsetWidth), dw - 90);
                ny = Math.min(Math.max(ny, 0), dh - 24);
                w.el.style.left = Math.round(nx) + "px";
                w.el.style.top = Math.round(ny) + "px";
            }
            function up(ev) {
                handle.removeEventListener("pointermove", move);
                handle.removeEventListener("pointerup", up);
                handle.removeEventListener("pointercancel", up);
                try { handle.releasePointerCapture(ev.pointerId); } catch (_) {}
            }
            handle.addEventListener("pointermove", move);
            handle.addEventListener("pointerup", up);
            handle.addEventListener("pointercancel", up);
        });
    }

    function enableResize(w, grip) {
        grip.addEventListener("pointerdown", function (e) {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            focusWindow(w);
            const sx = e.clientX;
            const sy = e.clientY;
            const ow = w.el.offsetWidth;
            const oh = w.el.offsetHeight;
            const left = w.el.offsetLeft;
            const top = w.el.offsetTop;
            try { grip.setPointerCapture(e.pointerId); } catch (_) {}
            function move(ev) {
                const maxW = desktop.clientWidth - left;
                const maxH = desktop.clientHeight - top;
                w.el.style.width = Math.min(Math.max(ow + ev.clientX - sx, 240), Math.max(maxW, 240)) + "px";
                w.el.style.height = Math.min(Math.max(oh + ev.clientY - sy, 150), Math.max(maxH, 150)) + "px";
            }
            function up(ev) {
                grip.removeEventListener("pointermove", move);
                grip.removeEventListener("pointerup", up);
                grip.removeEventListener("pointercancel", up);
                try { grip.releasePointerCapture(ev.pointerId); } catch (_) {}
            }
            grip.addEventListener("pointermove", move);
            grip.addEventListener("pointerup", up);
            grip.addEventListener("pointercancel", up);
        });
    }

    window.addEventListener("resize", function () {
        const dw = desktop.clientWidth;
        const dh = desktop.clientHeight;
        wins.forEach(function (w) {
            if (w.resizable) {
                if (isSmall() && !w.maximized) {
                    w.autoMax = true;
                    w.setMaximized(true);
                } else if (!isSmall() && w.autoMax && w.maximized) {
                    w.autoMax = false;
                    w.setMaximized(false);
                }
            }
            if (!w.maximized) {
                const width = Math.min(w.el.offsetWidth, dw - 6);
                const height = Math.min(w.el.offsetHeight, dh - 6);
                if (w.el.offsetWidth !== width) w.el.style.width = width + "px";
                if (w.el.offsetHeight !== height && !w.dialog) w.el.style.height = height + "px";
                w.el.style.left = Math.max(0, Math.min(w.el.offsetLeft, dw - width)) + "px";
                w.el.style.top = Math.max(0, Math.min(w.el.offsetTop, dh - Math.min(height, 40))) + "px";
            }
        });
    });

    /* =====================================================
       DIALOGS
       ===================================================== */

    function infoGlyph() {
        return '<svg class="pxi" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">' +
            '<circle cx="16" cy="16" r="14" fill="#000"/><circle cx="16" cy="16" r="13" fill="#ffffe1"/>' +
            '<circle cx="16" cy="16" r="11" fill="#000080"/><path fill="#fff" d="M14 8h4v4h-4zM14 14h4v10h-4z"/></svg>';
    }

    function messageBox(o) {
        const content = el("div", "dbody");
        content.innerHTML = '<div class="dialog-row"><div class="dicon">' + (o.iconHtml || infoGlyph()) +
            '</div><div class="dtext"></div></div><div class="dialog-buttons"></div>';
        const text = $(".dtext", content);
        (o.lines || []).forEach(function (l, i) {
            const p = el("p");
            if (i === 0 && o.boldFirst) p.style.fontWeight = "bold";
            p.textContent = l;
            text.appendChild(p);
        });
        const btns = $(".dialog-buttons", content);
        let win;
        (o.buttons || [{ label: "OK" }]).forEach(function (b, i) {
            const bt = el("button", "btn" + (i === 0 ? " default" : ""));
            bt.type = "button";
            bt.textContent = b.label;
            bt.addEventListener("click", function () {
                if (b.action) b.action();
                if (b.keepOpen !== true) closeWindow(win);
            });
            btns.appendChild(bt);
        });
        win = createWindow({ dialog: true, title: o.title, icon: o.icon || "app", w: o.w || 340, content: content });
        const first = $(".btn", btns);
        if (first) first.focus();
        return win;
    }

    function aboutBox() {
        messageBox({
            title: "About LIVMORE",
            icon: "folder",
            iconHtml: '<img src="assets/logo-black.png" width="36" alt="" style="display:block">',
            w: 360,
            lines: [
                "LIVMORE",
                "An evening of ideas. A room full of possibilities.",
                "Curiosity brings us together.",
                "\u00A9 2026 Livmore. All rights reserved."
            ],
            boldFirst: true
        });
    }

    function shutdownDialog() {
        const content = el("div", "dbody");
        content.innerHTML =
            '<div class="dialog-row"><div class="dicon">' + icon("app", 32) + '</div><div class="dtext">' +
            '<p>What do you want the computer to do?</p>' +
            '<label class="radiorow"><input type="radio" name="sd" value="shutdown" checked>Shut down the computer?</label>' +
            '<label class="radiorow"><input type="radio" name="sd" value="restart">Restart the computer?</label>' +
            "</div></div>" +
            '<div class="dialog-buttons"><button type="button" class="btn default" data-act="ok">Yes</button>' +
            '<button type="button" class="btn" data-act="no">No</button></div>';
        const win = createWindow({ dialog: true, title: "Shut Down Windows", icon: "app", w: 330, content: content });
        $('[data-act="no"]', content).addEventListener("click", function () { closeWindow(win); });
        $('[data-act="ok"]', content).addEventListener("click", function () {
            const v = $('input[name="sd"]:checked', content).value;
            closeWindow(win);
            if (v === "restart") {
                try { sessionStorage.removeItem("livmore-booted"); } catch (e) {}
                location.reload();
            } else {
                const s = $("#shutdown");
                s.classList.add("on");
                s.addEventListener("click", function () {
                    try { sessionStorage.removeItem("livmore-booted"); } catch (e) {}
                    location.reload();
                }, { once: true });
            }
        });
        $('[data-act="ok"]', content).focus();
    }

    /* =====================================================
       EXPLORER
       ===================================================== */

    function findExplorer(id) {
        let found = null;
        wins.forEach(function (w) {
            if (w.kind === "explorer" && w.state.loc === id) found = w;
        });
        return found;
    }

    function openFolder(id) {
        const existing = findExplorer(id);
        if (existing) {
            restoreWindow(existing);
            return existing;
        }

        const state = { loc: id, back: [], fwd: [], view: "large", sel: new Set() };
        let win = null;

        const root = el("div", "explorer");
        root.innerHTML =
            '<div class="toolbar">' +
            '<button class="tool" type="button" data-t="back">' + glyph("back") + "<span>Back</span></button>" +
            '<button class="tool" type="button" data-t="forward">' + glyph("forward") + "<span>Forward</span></button>" +
            '<button class="tool" type="button" data-t="up">' + glyph("up") + "<span>Up</span></button>" +
            "</div>" +
            '<div class="addressbar"><span class="albl">Address</span>' +
            '<div class="addr" tabindex="0" role="combobox" aria-label="Address"><span class="aicon"></span><span class="atext"></span>' +
            '<button class="adrop" type="button" aria-label="Show path">' + glyph("drop") + "</button></div></div>" +
            '<div class="client" tabindex="-1"><div class="files large"></div></div>' +
            '<div class="statusbar"><div class="cell count"></div><div class="cell small size"></div></div>';

        const filesEl = $(".files", root);
        const clientEl = $(".client", root);
        const btnBack = $('[data-t="back"]', root);
        const btnFwd = $('[data-t="forward"]', root);
        const btnUp = $('[data-t="up"]', root);
        const addr = $(".addr", root);

        function node() { return FS[state.loc]; }

        function items() { return node().children.map(function (c) { return FS[c]; }); }

        function render() {
            const n = node();
            const kids = items();
            win.setTitle(n.name);
            win.setIcon(n.special === "recycle" ? "recycle" : "folder");
            $(".aicon", root).innerHTML = icon(n.special === "recycle" ? "recycle" : "folder", 16);
            $(".atext", root).textContent = pathOf(n);
            btnBack.disabled = !state.back.length;
            btnFwd.disabled = !state.fwd.length;
            btnUp.disabled = !n.parent;

            filesEl.className = "files " + state.view;
            filesEl.innerHTML = "";
            kids.forEach(function (k) {
                const f = el("div", "file");
                f.setAttribute("role", "button");
                f.tabIndex = 0;
                f.dataset.id = k.id;
                f.setAttribute("aria-label", k.name + (k.type === "folder" ? ", folder" : ", " + k.info));
                f.innerHTML = '<div class="glyph">' + icon(k.type === "folder" ? "folder" : k.icon, state.view === "list" ? 16 : 32) +
                    '</div><span class="label"></span>';
                $(".label", f).textContent = k.name;
                filesEl.appendChild(f);
            });
            updateSelection();
        }

        function updateSelection() {
            const kids = items();
            filesEl.querySelectorAll(".file").forEach(function (f) {
                f.classList.toggle("selected", state.sel.has(f.dataset.id));
            });
            const n = state.sel.size;
            $(".count", root).textContent = n ? n + " object(s) selected" : kids.length + " object(s)";
            let size = "";
            if (n === 1) {
                const one = FS[Array.from(state.sel)[0]];
                if (one && one.type === "file") size = one.size;
            }
            $(".size", root).textContent = size;
        }

        function go(id, push) {
            if (push !== false) {
                state.back.push(state.loc);
                state.fwd = [];
            }
            state.loc = id;
            state.sel.clear();
            render();
            clientEl.scrollTop = 0;
        }

        function goBack() {
            if (!state.back.length) return;
            state.fwd.push(state.loc);
            state.loc = state.back.pop();
            state.sel.clear();
            render();
        }

        function goForward() {
            if (!state.fwd.length) return;
            state.back.push(state.loc);
            state.loc = state.fwd.pop();
            state.sel.clear();
            render();
        }

        function goUp() {
            const p = node().parent;
            if (p) go(p, true);
        }

        function openItem(k) {
            if (!k) return;
            if (k.type === "folder") openFolder(k.id);
            else openFile(k);
        }

        function openSelected() {
            const first = Array.from(state.sel)[0];
            if (first) openItem(FS[first]);
        }

        btnBack.addEventListener("click", goBack);
        btnFwd.addEventListener("click", goForward);
        btnUp.addEventListener("click", goUp);

        function showPath() {
            const list = ancestors(node()).map(function (a) {
                return {
                    label: pathOf(a).replace(/&/g, "&&"),
                    checked: a.id === state.loc,
                    action: function () { if (a.id !== state.loc) go(a.id, true); }
                };
            });
            showMenu(addr, list, null);
        }
        $(".adrop", root).addEventListener("pointerdown", function (e) {
            e.preventDefault();
            if (openMenu && openMenu.anchor === addr) closeMenu();
            else showPath();
        });

        /* selection + "double click" (two clicks within 500ms on the same item) */
        let lastId = null;
        let lastTime = 0;
        clientEl.addEventListener("click", function (e) {
            const f = e.target.closest(".file");
            if (!f) {
                state.sel.clear();
                updateSelection();
                lastId = null;
                return;
            }
            const id = f.dataset.id;
            const now = Date.now();
            state.sel.clear();
            state.sel.add(id);
            updateSelection();
            if (lastId === id && now - lastTime < (isCoarse() ? 900 : 550)) {
                lastId = null;
                openItem(FS[id]);
            } else {
                lastId = id;
                lastTime = now;
            }
        });
        clientEl.addEventListener("focusin", function (e) {
            const f = e.target.closest(".file");
            if (f && !state.sel.has(f.dataset.id)) {
                state.sel.clear();
                state.sel.add(f.dataset.id);
                updateSelection();
            }
        });
        clientEl.addEventListener("keydown", function (e) {
            if (e.key === "Enter") {
                e.preventDefault();
                openSelected();
            }
        });

        const menus = [
            {
                label: "&File",
                items: function () {
                    return [
                        { label: "&Open", disabled: state.sel.size === 0, action: openSelected },
                        { sep: true },
                        { label: "&Close", action: function () { closeWindow(win); } }
                    ];
                }
            },
            {
                label: "&Edit",
                items: function () {
                    return [{
                        label: "Select &All",
                        action: function () {
                            items().forEach(function (k) { state.sel.add(k.id); });
                            updateSelection();
                        }
                    }];
                }
            },
            {
                label: "&View",
                items: function () {
                    return [
                        { label: "Lar&ge Icons", checked: state.view === "large", action: function () { state.view = "large"; render(); } },
                        { label: "&List", checked: state.view === "list", action: function () { state.view = "list"; render(); } },
                        { sep: true },
                        { label: "&Refresh", action: function () { render(); } }
                    ];
                }
            },
            {
                label: "&Help",
                items: function () {
                    return [{ label: "&About LIVMORE", action: aboutBox }];
                }
            }
        ];

        win = createWindow({
            kind: "explorer",
            title: FS[id].name,
            icon: FS[id].special === "recycle" ? "recycle" : "folder",
            w: 440,
            h: 330,
            content: root,
            state: state,
            menus: menus
        });
        render();
        return win;
    }

    /* =====================================================
       FILES: image viewer + registration application
       ===================================================== */

    function openFile(k) {
        if (k.kind === "app") openRegister();
        else if (k.kind === "image") openImage(k);
    }

    function simpleMenus(getWin) {
        return [
            { label: "&File", items: function () { return [{ label: "&Close", action: function () { closeWindow(getWin()); } }]; } },
            { label: "&Help", items: function () { return [{ label: "&About LIVMORE", action: aboutBox }]; } }
        ];
    }

    function openImage(k) {
        const id = "img-" + k.id;
        if (wins.has(id)) {
            restoreWindow(wins.get(id));
            return;
        }
        const root = el("div", "explorer");
        root.innerHTML = '<div class="viewer"><img alt=""></div><div class="statusbar"><div class="cell"></div><div class="cell small"></div></div>';
        const img = $("img", root);
        img.src = k.src;
        img.alt = k.name + " (Livmore poster)";
        $(".statusbar .cell", root).textContent = k.dims;
        $(".statusbar .small", root).textContent = k.size;
        let win;
        const dh = desktop.clientHeight;
        win = createWindow({
            id: id,
            kind: "viewer",
            title: k.name,
            icon: "image",
            w: 400,
            h: Math.min(600, dh - 20),
            content: root,
            menus: simpleMenus(function () { return win; })
        });
    }

    function openRegister() {
        if (wins.has("register")) {
            restoreWindow(wins.get("register"));
            return;
        }
        const tpl = document.getElementById("register-template");
        const content = tpl.content.firstElementChild.cloneNode(true);
        let win;
        const dw = desktop.clientWidth;
        const dh = desktop.clientHeight;
        win = createWindow({
            id: "register",
            kind: "app",
            title: "Register for Lecture",
            icon: "app",
            w: Math.min(580, dw - 20),
            h: Math.min(650, dh - 16),
            center: true,
            content: content,
            menus: simpleMenus(function () { return win; })
        });
        initRegistrationForm();
        const cancel = document.getElementById("cancelButton");
        if (cancel) cancel.addEventListener("click", function () { closeWindow(win); });
    }

    /* =====================================================
       ORIGINAL REGISTRATION SCRIPT (unchanged)
       Runs once the registration window has been inserted
       into the page, so every element ID resolves as before.
       ===================================================== */

    function initRegistrationForm() {
    const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxO4J7YtS3U1-ScZZSkAmWy2UZS5i3tHamqYwgS8pGZnpJB7nJjK7wRwBM83SQ9hE9r/exec";

    const form = document.getElementById("registrationForm");
    const button = document.getElementById("submitButton");
    const message = document.getElementById("message");

    // SEATS — change these if the price or the seat limit changes
    const TICKET_PRICE = 500;
    const MAX_SEATS = 10;

    const seatsSelect = document.getElementById("seats");
    const totalLine = document.getElementById("total");

    function updateTotal() {
        const seats = Number(seatsSelect.value) || 1;
        const amount = (seats * TICKET_PRICE).toLocaleString("en-US");
        totalLine.textContent = "Total to pay: NPR " + amount;
        const payAmount = document.getElementById("payAmount");
        if (payAmount) {
            payAmount.textContent = "Amount to pay: NPR " + amount;
        }
    }

    seatsSelect.addEventListener("change", updateTotal);
    updateTotal();

    form.addEventListener("submit", function(event) {
        event.preventDefault();

        // AGE VALIDATION — FRONTEND
        const ageInput = document.getElementById("age");
        const age = ageInput.valueAsNumber;

        if (!Number.isInteger(age) || age < 18) {
            message.textContent =
                "You must be at least 18 years old to register for Livmore.";
            ageInput.focus();
            return;
        }

        // SEATS VALIDATION — FRONTEND
        const seats = Number(seatsSelect.value);

        if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) {
            message.textContent =
                "Please choose between 1 and " + MAX_SEATS + " seats.";
            seatsSelect.focus();
            return;
        }

        const file = document.getElementById("screenshot").files[0];

        if (!file) {
            message.textContent = "Please upload your payment screenshot.";
            return;
        }

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            message.textContent = "Please upload a JPG, PNG, or WebP image.";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            message.textContent = "Your screenshot must be smaller than 5 MB.";
            return;
        }

        if (document.getElementById("website").value.trim() !== "") {
            return;
        }

        if (SCRIPT_URL.includes("PASTE_YOUR")) {
            message.textContent = "Registration system URL is missing.";
            return;
        }

        button.disabled = true;
        button.textContent = "Submitting...";
        message.textContent = "Please wait. Sending your registration...";

        const reader = new FileReader();

        reader.onload = function() {
            const registration = {
                name: document.getElementById("name").value.trim(),
                email: document.getElementById("email").value.trim(),
                phone: document.getElementById("phone").value.trim(),
                age: age,
                seats: seats,
                occupation: document.getElementById("occupation").value.trim(),
                paymentScreenshot: reader.result,
                website: ""
            };

            const token =
                Date.now().toString() +
                Math.random().toString(36).slice(2);

            const submission = document.createElement("form");
            submission.method = "POST";
            submission.action = SCRIPT_URL;
            submission.target = "_self";
            submission.style.display = "none";

            const payloadInput = document.createElement("input");
            payloadInput.type = "hidden";
            payloadInput.name = "payload";
            payloadInput.value = JSON.stringify(registration);

            const tokenInput = document.createElement("input");
            tokenInput.type = "hidden";
            tokenInput.name = "token";
            tokenInput.value = token;

            submission.appendChild(payloadInput);
            submission.appendChild(tokenInput);
            document.body.appendChild(submission);

            submission.submit();
        };

        reader.onerror = function() {
            message.textContent =
                "Could not read your screenshot. Please try again.";

            button.disabled = false;
            button.textContent = "Submit Registration";
        };

        reader.readAsDataURL(file);
    });
    }

    /* =====================================================
       DESKTOP ICONS
       ===================================================== */

    const DESKTOP = [
        { id: "livmore", name: "LIVMORE", icon: "folder", open: function () { openFolder("livmore"); } },
        { id: "recycle", name: "Recycle Bin", icon: "recycle", open: function () { openFolder("recycle"); } }
    ];

    let selectedIcon = null;
    let lastIconId = null;
    let lastIconTime = 0;

    function selectIcon(id) {
        selectedIcon = id;
        iconsEl.querySelectorAll(".icon").forEach(function (n) {
            n.classList.toggle("selected", n.dataset.id === id);
        });
    }

    DESKTOP.forEach(function (d) {
        const n = el("div", "icon");
        n.setAttribute("role", "button");
        n.tabIndex = 0;
        n.dataset.id = d.id;
        n.setAttribute("aria-label", d.name);
        n.innerHTML = '<div class="glyph">' + icon(d.icon, 32) + '</div><span class="label"></span>';
        $(".label", n).textContent = d.name;
        n.addEventListener("click", function (e) {
            e.stopPropagation();
            const now = Date.now();
            selectIcon(d.id);
            if (lastIconId === d.id && now - lastIconTime < (isCoarse() ? 900 : 550)) {
                lastIconId = null;
                d.open();
            } else {
                lastIconId = d.id;
                lastIconTime = now;
            }
        });
        n.addEventListener("focus", function () { selectIcon(d.id); });
        n.addEventListener("keydown", function (e) {
            if (e.key === "Enter") {
                e.preventDefault();
                d.open();
            }
        });
        iconsEl.appendChild(n);
    });

    desktop.addEventListener("click", function (e) {
        if (!e.target.closest(".icon")) {
            selectIcon(null);
            lastIconId = null;
        }
    });

    /* =====================================================
       START MENU, TASKBAR, CLOCK
       ===================================================== */

    let startOpen = false;
    const startBtn = $("#startbtn");
    const startMenu = $("#startmenu");

    startBtn.innerHTML = flagIcon() + "<span>Start</span>";
    $("#trayicon").innerHTML = speakerIcon();

    function toggleStart(on) {
        startOpen = typeof on === "boolean" ? on : !startOpen;
        startMenu.classList.toggle("open", startOpen);
        startBtn.classList.toggle("pressed", startOpen);
        startBtn.setAttribute("aria-expanded", startOpen ? "true" : "false");
    }

    startBtn.addEventListener("click", function () { toggleStart(); });

    (function buildStart() {
        const list = $("#smlist");
        function item(name, iconName, fn) {
            const b = el("button", "sm-item", icon(iconName, 24) + "<span></span>");
            b.type = "button";
            b.setAttribute("role", "menuitem");
            $("span", b).textContent = name;
            b.addEventListener("click", function () {
                toggleStart(false);
                fn();
            });
            list.appendChild(b);
        }
        item("LIVMORE", "folder", function () { openFolder("livmore"); });
        item("Register for Lecture", "app", function () { openRegister(); });
        list.appendChild(el("hr"));
        item("Classic Website", "image", function () { window.location.href = "classic.html"; });
        list.appendChild(el("hr"));
        item("Shut Down...", "app", shutdownDialog);
    })();

    function tick() {
        const d = new Date();
        $("#clock").textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        $("#tray").title = d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    }
    tick();
    setInterval(tick, 15000);

    /* =====================================================
       BOOT
       ===================================================== */

    const splash = $("#splash");

    function finishBoot() {
        if (!splash || splash.classList.contains("gone")) return;
        splash.classList.add("gone");
        try { sessionStorage.setItem("livmore-booted", "1"); } catch (e) {}
        showHint();
    }

    function showHint() {
        if (wins.size) return;
        const h = el("div", "hint");
        h.textContent = (isCoarse() ? "Double-tap" : "Double-click") + " the LIVMORE folder to open it.";
        desktop.appendChild(h);
    }

    if (document.documentElement.classList.contains("booted")) {
        showHint();
    } else {
        const skip = function () { finishBoot(); };
        splash.addEventListener("pointerdown", skip);
        document.addEventListener("keydown", skip, { once: true });
        setTimeout(finishBoot, 1700);
    }
})();

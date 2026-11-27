/*
 * BulkGifRemover, an Equicord userplugin
 * Copyright (c) 2026
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { classNameFactory } from "@api/Styles";
import { useEffect, useMemo, useState } from "@webpack/common";

import {
    clearTrash,
    FavoriteEntry,
    getFavorites,
    getTrash,
    removeFavorites,
    TrashBatch,
    undoLastRemoval
} from "./gifs";

const cl = classNameFactory("vc-bgr-");

function Btn({ onClick, disabled, variant, children }: {
    onClick(): void;
    disabled?: boolean;
    variant?: "danger" | "danger-outline" | "positive" | "link";
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            className={cl("btn", variant && `btn-${variant}`)}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </button>
    );
}

function Thumb({ entry, selected, onToggle }: { entry: FavoriteEntry; selected: boolean; onToggle(): void; }) {
    const [, gif] = entry;

    return (
        <div className={cl("thumb", { selected })} onClick={onToggle}>
            {gif.format === 2
                ? <video src={gif.src} muted preload="metadata" />
                : <img src={gif.src} loading="lazy" />}
            {selected && <span className={cl("mark")}>✕</span>}
        </div>
    );
}

export function BulkRemoverPanel() {
    const [favorites, setFavorites] = useState<FavoriteEntry[]>(getFavorites);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [trash, setTrash] = useState<TrashBatch[]>([]);
    const [status, setStatus] = useState("");

    useEffect(() => {
        getTrash().then(setTrash);
    }, []);

    // Discord applies the settings update asynchronously, so give it a moment before re-reading.
    const refresh = () => setTimeout(() => setFavorites(getFavorites()), 400);

    const allUrls = useMemo(() => favorites.map(([url]) => url), [favorites]);
    const lastBatch = trash[trash.length - 1];
    const lastCount = lastBatch ? Object.keys(lastBatch.items).length : 0;

    const toggle = (url: string) => {
        const next = new Set(selected);
        next.has(url) ? next.delete(url) : next.add(url);
        setSelected(next);
    };

    const doRemove = async (urls: string[], message: string) => {
        setTrash(await removeFavorites(urls));
        setStatus(`${message} You can undo it below.`);
        setSelected(new Set());
        refresh();
    };

    const removeSelected = () => {
        if (!selected.size) return;
        doRemove([...selected], `Removed ${selected.size} GIF(s).`);
    };

    const removeAll = () => {
        if (!allUrls.length) return;
        if (!confirm(`Remove ALL ${allUrls.length} favorite GIFs? You can undo this afterwards.`)) return;
        doRemove(allUrls, "Removed all favorite GIFs.");
    };

    const undo = async () => {
        const { trash: next, restored } = await undoLastRemoval();
        setTrash(next);
        if (restored) setStatus(`Restored ${restored} GIF(s).`);
        refresh();
    };

    const emptyHistory = async () => {
        if (!confirm("Empty the undo history? Removed GIFs can no longer be restored.")) return;
        await clearTrash();
        setTrash([]);
        setStatus("Undo history emptied.");
    };

    const backup = async () => {
        try {
            await navigator.clipboard.writeText(JSON.stringify(Object.fromEntries(favorites), null, 2));
            setStatus("Favorites backup copied to clipboard.");
        } catch {
            setStatus("Could not copy to clipboard.");
        }
    };

    return (
        <section className={cl("panel")}>
            <div className={cl("summary")}>
                {favorites.length} favorite GIFs · {selected.size} selected. Click a GIF to select it.
            </div>

            <div className={cl("actions")}>
                <Btn onClick={() => setSelected(new Set(allUrls))}>Select all</Btn>
                <Btn onClick={() => setSelected(new Set())}>Clear selection</Btn>
                <Btn variant="danger" disabled={!selected.size} onClick={removeSelected}>Remove selected</Btn>
                <Btn variant="danger-outline" onClick={removeAll}>Remove all</Btn>
                <Btn onClick={backup}>Copy backup (JSON)</Btn>
                <Btn onClick={() => setFavorites(getFavorites())}>Refresh</Btn>
            </div>

            <div className={cl("undo")}>
                <Btn variant="positive" disabled={!lastBatch} onClick={undo}>
                    {lastBatch ? `Undo last removal (${lastCount} GIF${lastCount > 1 ? "s" : ""})` : "Nothing to undo"}
                </Btn>
                {trash.length > 0 && (
                    <>
                        <span>{trash.length} removal{trash.length > 1 ? "s" : ""} in history</span>
                        <Btn variant="link" onClick={emptyHistory}>Empty history</Btn>
                    </>
                )}
            </div>

            {status && <div className={cl("status")}>{status}</div>}

            <div className={cl("grid")}>
                {favorites.map(entry => (
                    <Thumb
                        key={entry[0]}
                        entry={entry}
                        selected={selected.has(entry[0])}
                        onToggle={() => toggle(entry[0])}
                    />
                ))}
            </div>
        </section>
    );
}

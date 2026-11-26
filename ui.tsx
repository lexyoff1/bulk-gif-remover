/*
 * BulkGifRemover, an Equicord userplugin
 * Copyright (c) 2026
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { classNameFactory } from "@api/Styles";
import { copyWithToast } from "@utils/discord";
import { Button, Text, Toasts, useEffect, useMemo, useState } from "@webpack/common";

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

function toast(message: string, type = Toasts.Type.SUCCESS) {
    Toasts.show({ message, id: Toasts.genId(), type });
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
        toast(`${message} You can undo it below.`);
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
        if (restored) toast(`Restored ${restored} GIF(s)`);
        refresh();
    };

    const emptyHistory = async () => {
        if (!confirm("Empty the undo history? Removed GIFs can no longer be restored.")) return;
        await clearTrash();
        setTrash([]);
    };

    const backup = () => {
        const json = JSON.stringify(Object.fromEntries(favorites), null, 2);
        copyWithToast(json, "Favorites backup copied to clipboard!");
    };

    return (
        <section className={cl("panel")}>
            <Text variant="text-md/normal" className={cl("summary")}>
                {favorites.length} favorite GIFs · {selected.size} selected. Click a GIF to select it.
            </Text>

            <div className={cl("actions")}>
                <Button size={Button.Sizes.SMALL} onClick={() => setSelected(new Set(allUrls))}>
                    Select all
                </Button>
                <Button size={Button.Sizes.SMALL} color={Button.Colors.PRIMARY} onClick={() => setSelected(new Set())}>
                    Clear selection
                </Button>
                <Button size={Button.Sizes.SMALL} color={Button.Colors.RED} disabled={!selected.size} onClick={removeSelected}>
                    Remove selected
                </Button>
                <Button size={Button.Sizes.SMALL} color={Button.Colors.RED} look={Button.Looks.OUTLINED} onClick={removeAll}>
                    Remove all
                </Button>
                <Button size={Button.Sizes.SMALL} color={Button.Colors.PRIMARY} onClick={backup}>
                    Copy backup (JSON)
                </Button>
                <Button size={Button.Sizes.SMALL} color={Button.Colors.PRIMARY} onClick={() => setFavorites(getFavorites())}>
                    Refresh
                </Button>
            </div>

            <div className={cl("undo")}>
                <Button size={Button.Sizes.SMALL} color={Button.Colors.GREEN} disabled={!lastBatch} onClick={undo}>
                    {lastBatch ? `Undo last removal (${lastCount} GIF${lastCount > 1 ? "s" : ""})` : "Nothing to undo"}
                </Button>
                {trash.length > 0 && (
                    <>
                        <Text variant="text-sm/normal">
                            {trash.length} removal{trash.length > 1 ? "s" : ""} in history
                        </Text>
                        <Button size={Button.Sizes.SMALL} color={Button.Colors.PRIMARY} look={Button.Looks.LINK} onClick={emptyHistory}>
                            Empty history
                        </Button>
                    </>
                )}
            </div>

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

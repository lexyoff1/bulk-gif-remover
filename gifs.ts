/*
 * BulkGifRemover, an Equicord userplugin
 * Copyright (c) 2026
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { findByPropsLazy, findStoreLazy } from "@webpack";

const UserSettingsProtoStore = findStoreLazy("UserSettingsProtoStore");
const { FrecencyUserSettingsActionCreators } = findByPropsLazy("FrecencyUserSettingsActionCreators");

const TRASH_KEY = "BulkGifRemover_trash";
const MAX_BATCHES = 20;

export interface FavoriteGif {
    /** 1 = image, 2 = video */
    format: number;
    src: string;
    width: number;
    height: number;
    order: number;
}

export type FavoriteEntry = [url: string, gif: FavoriteGif];

/** One removal action, kept so it can be undone. */
export interface TrashBatch {
    time: number;
    items: Record<string, FavoriteGif>;
}

/** Returns every favorited GIF, newest first. */
export function getFavorites(): FavoriteEntry[] {
    const gifs: Record<string, FavoriteGif> =
        UserSettingsProtoStore.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs ?? {};

    return Object.entries(gifs).sort((a, b) => (b[1].order ?? 0) - (a[1].order ?? 0));
}

export async function getTrash(): Promise<TrashBatch[]> {
    return (await DataStore.get<TrashBatch[]>(TRASH_KEY)) ?? [];
}

/**
 * Saves the GIFs to the undo history (persisted, survives restarts),
 * then removes them from the favorites in a single settings update.
 */
export async function removeFavorites(urls: string[]): Promise<TrashBatch[]> {
    const trash = await getTrash();
    if (!urls.length) return trash;

    const current = Object.fromEntries(getFavorites());
    const items: Record<string, FavoriteGif> = {};
    for (const url of urls) {
        if (current[url]) items[url] = { ...current[url] };
    }

    const next = [...trash, { time: Date.now(), items }].slice(-MAX_BATCHES);
    await DataStore.set(TRASH_KEY, next);

    FrecencyUserSettingsActionCreators.updateAsync(
        "favoriteGifs",
        (data: any) => {
            for (const url of urls) delete data.gifs[url];
        },
        0
    );

    return next;
}

/** Puts the most recent removal back into the favorites. Returns the new history and how many GIFs came back. */
export async function undoLastRemoval(): Promise<{ trash: TrashBatch[]; restored: number; }> {
    const trash = await getTrash();
    const last = trash[trash.length - 1];
    if (!last) return { trash, restored: 0 };

    FrecencyUserSettingsActionCreators.updateAsync(
        "favoriteGifs",
        (data: any) => {
            for (const [url, gif] of Object.entries(last.items)) data.gifs[url] = gif;
        },
        0
    );

    const next = trash.slice(0, -1);
    await DataStore.set(TRASH_KEY, next);
    return { trash: next, restored: Object.keys(last.items).length };
}

export async function clearTrash() {
    await DataStore.set(TRASH_KEY, []);
}

/*
 * BulkGifRemover, an Equicord userplugin
 * Copyright (c) 2026
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

import { BulkRemoverPanel } from "./ui";

const settings = definePluginSettings({
    manager: {
        type: OptionType.COMPONENT,
        component: BulkRemoverPanel
    }
});

export default definePlugin({
    name: "BulkGifRemover",
    description: "Select and remove many favorited GIFs at once from the plugin settings",
    authors: [{ name: "lexy_off1", id: 1282035608688132106n }],
    settings
});

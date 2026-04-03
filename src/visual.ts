"use strict";

import powerbi from "powerbi-visuals-api";
import "./../style/visual.less";
import { sanitizeHTML, minimizeHTML } from "./sanitizer";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;

export class Visual implements IVisual {
    private container: HTMLElement;

    constructor(options: VisualConstructorOptions) {
        this.container = document.createElement("div");
        this.container.className = "html-visual-container";
        options.element.appendChild(this.container);
    }

    public update(options: VisualUpdateOptions) {
        this.container.innerHTML = "";

        const dataView = options.dataViews?.[0];
        if (!dataView?.table?.rows?.length) {
            this.showPlaceholder();
            return;
        }

        try {
            const rows = dataView.table.rows;
            const htmlParts: string[] = [];

            for (const row of rows) {
                const value = row[0];
                if (value !== null && value !== undefined) {
                    htmlParts.push(String(value));
                }
            }

            if (htmlParts.length === 0) {
                this.showPlaceholder();
                return;
            }

            const rawHTML = htmlParts.join("");
            const cleanHTML = minimizeHTML(sanitizeHTML(rawHTML));
            this.container.innerHTML = cleanHTML;
        } catch {
            this.container.innerHTML =
                '<div class="html-visual-error">Error rendering HTML content</div>';
        }
    }

    private showPlaceholder(): void {
        this.container.innerHTML =
            '<div class="html-visual-placeholder">Add HTML content to the data field</div>';
    }
}

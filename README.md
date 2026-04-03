# powerbi-visuals-html
Power BI HTML Viewer

This custom visual for Power BI allows you to render sanitized HTML and CSS content directly inside a report. JavaScript is automatically stripped for security.

### Features

- Render HTML content from a column or DAX measure
- Full CSS support via inline styles and `<style>` tags
- Built-in sanitizer: scripts, iframes, event handlers, and dangerous URLs are removed
- No external dependencies

### Setting Up Environment

Before starting, follow [this guide](https://learn.microsoft.com/en-us/power-bi/developer/visuals/environment-setup) to set up your environment.

### Install dependencies

```
npm install
```

### Start dev server

```
pbiviz start
```

### Package the visual

```
pbiviz package
```

The `.pbiviz` file will be generated in the `dist/` folder. Import it into Power BI Desktop or the Power BI Service.

### Usage

1. Add the visual to your report
2. Drag a text column or measure containing HTML into the **HTML** data field
3. The visual renders the sanitized HTML content

import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { WidgetStructureValidator } from "../../packages/widget-validation";

for (const [variant, entry] of Object.entries({
    standard: "widget",
    runtime: "runtime-widget",
    "runtime-shadow": "runtime-shadow-widget",
})) {
    test(`${variant} requires unchanged shared journey models`, t => {
        const root = mkdtempSync(resolve(tmpdir(), "journey-"));
        t.after(() => rmSync(root, { recursive: true, force: true }));
        const widget = resolve(root, "widgets/example");
        const templates = resolve(root, "packages/widget-template");
        const shared = resolve(templates, "shared");
        mkdirSync(resolve(templates, variant), { recursive: true });
        mkdirSync(resolve(widget, "api"), { recursive: true });
        writeFileSync(resolve(widget, "api", entry + ".tsx"), "");
        cpSync("packages/widget-template/shared", shared, { recursive: true });
        cpSync(shared, widget, { recursive: true });
        const validate = () => new WidgetStructureValidator(root).validate("example");
        for (const name of ["Analytics", "Observability"]) {
            const file = `src/activity/Model/${name}.ts`;
            const actual = resolve(widget, file);
            const canonical = resolve(shared, file);
            const baseline = validate();
            assert.ok(!baseline.modified?.includes(file));
            assert.ok(!baseline.canonicalMissing?.includes(file));
            assert.ok(!baseline.missing?.includes(file));
            writeFileSync(actual, "drift");
            assert.ok(validate().modified?.includes(file));
            rmSync(actual);
            assert.deepEqual(validate().missing?.filter(path => path === file), [file]);
            cpSync(canonical, actual);
            rmSync(canonical);
            assert.ok(validate().canonicalMissing?.includes(file));
            cpSync(actual, canonical);
        }
    });
}

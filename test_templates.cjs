const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const load = file => JSON.parse(fs.readFileSync(file, "utf8"));

for (const file of ["workflow_template.json", "weekly_report_template.json"]) {
  const flow = load(file);
  test(file + " has a connected, inactive template", () => {
    assert.equal(flow.active, false);
    const names = new Set(flow.nodes.map(node => node.name));
    assert.equal(names.size, flow.nodes.length);
    const visited = new Set();
    function visit(name) {
      assert.ok(names.has(name));
      if (visited.has(name)) return;
      visited.add(name);
      for (const edge of (flow.connections[name]?.main ?? []).flat()) visit(edge.node);
    }
    visit(flow.nodes[0].name);
    assert.equal(visited.size, names.size);
  });
  test(file + " serializes provider messages as JSON", () => {
    const node = flow.nodes.find(item => item.type === "n8n-nodes-base.httpRequest");
    assert.equal(node.parameters.genericAuthType, "httpHeaderAuth");
    const input = {message: {text: 'Comprobante "Ñandú"\nImporte: $ 1.234,50'}};
    const expression = node.parameters.jsonBody.slice(3, -2);
    const body = JSON.parse(vm.runInNewContext(expression, {$json: input}));
    assert.equal(body.messages[0].role, "system");
    assert.equal(body.messages[1].role, "user");
    if (file === "workflow_template.json") assert.equal(body.messages[1].content, input.message.text);
  });
}

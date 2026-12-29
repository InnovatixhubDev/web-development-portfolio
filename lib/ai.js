"use strict";
/* One model turn. Tools run in the browser with the signed-in person's own records, so the model never sees more than they can. */
const E = process.env, provider = E.ANTHROPIC_API_KEY ? "anthropic" : E.OPENAI_API_KEY ? "openai" : "";
const model = E.AI_MODEL || (provider == "anthropic" ? "claude-sonnet-5-6" : "");
async function post(url, headers, body) { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(120000) }); const j = await r.json().catch(() => ({})); if (!r.ok) { console.error("[ai]", r.status, j.error?.message || ""); const e = new Error("The AI service did not answer"); e.code = r.status == 429 ? "rate_limited" : "ai_error"; throw e; } return j; }
async function turn(msgs, tools) {
  if (provider == "anthropic") {
    const j = await post((E.ANTHROPIC_BASE_URL || "https://api.anthropic.com") + "/v1/messages", { "x-api-key": E.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, { model, max_tokens: 4096, tools: tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema })),
      messages: msgs.map(m => m.role == "tool" ? { role: "user", content: m.results.map(r => ({ type: "tool_result", tool_use_id: r.id, content: r.content })) } : m.calls?.length ? { role: "assistant", content: [...(m.text ? [{ type: "text", text: m.text }] : []), ...m.calls.map(c => ({ type: "tool_use", id: c.id, name: c.name, input: c.input }))] } : { role: m.role, content: m.text }) });
    return { text: j.content.filter(c => c.type == "text").map(c => c.text).join(""), calls: j.content.filter(c => c.type == "tool_use").map(c => ({ id: c.id, name: c.name, input: c.input })), truncated: j.stop_reason == "max_tokens" };
  }
  const j = await post((E.OPENAI_BASE_URL || "https://api.openai.com/v1") + "/chat/completions", { authorization: "Bearer " + E.OPENAI_API_KEY }, { model, tools: tools.map(t => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } })),
    messages: msgs.flatMap(m => m.role == "tool" ? m.results.map(r => ({ role: "tool", tool_call_id: r.id, content: r.content })) : [{ role: m.role, content: m.text || null, ...(m.calls?.length ? { tool_calls: m.calls.map(c => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.input) } })) } : {}) }]) });
  const c = j.choices[0]; return { text: c.message.content || "", calls: (c.message.tool_calls || []).map(t => { let i = {}; try { i = JSON.parse(t.function.arguments || "{}"); } catch { } return { id: t.id, name: t.function.name, input: i }; }), truncated: c.finish_reason == "length" };
}
module.exports = { turn, on: !!(provider && model), provider, model };

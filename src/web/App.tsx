import { Activity, AlertTriangle, CheckCircle2, Clipboard, Clock3, Code2, RefreshCw, Webhook, Wrench } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Incident, SyncEvent } from "../domain/types";
import { api } from "./api";

const eventIcon = (event: SyncEvent) => event.source === "api" ? Code2 : event.source === "webhook" ? Webhook : Wrench;

export function App() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedTrace, setSelectedTrace] = useState("");
  const [severity, setSeverity] = useState("all");
  const [source, setSource] = useState("all");
  const [reportTab, setReportTab] = useState<"technical" | "customer">("technical");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void api.incidents().then((data) => {
      if (!active) return;
      setIncidents(data);
      setSelectedTrace(data[0]?.traceId ?? "");
    });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => incidents.filter((incident) => {
    const severityMatch = severity === "all" || incident.severity === severity;
    const sourceMatch = source === "all" || incident.events.some((event) => event.source === source);
    return severityMatch && sourceMatch;
  }), [incidents, severity, source]);
  const selected = incidents.find((incident) => incident.traceId === selectedTrace) ?? filtered[0];

  const reset = async () => {
    await api.reset();
    const data = await api.incidents();
    setIncidents(data);
    setSelectedTrace(data[0]?.traceId ?? "");
    setNotice("Seeded incidents restored.");
  };

  const copyReport = async () => {
    if (!selected) return;
    const report = reportTab === "technical" ? selected.technicalReport : selected.customerReport;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = report;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.append(textarea);
        textarea.select();
        if (!document.execCommand("copy")) throw new Error("Copy command was rejected");
        textarea.remove();
      }
      setNotice(`${reportTab === "technical" ? "Technical" : "Customer"} report copied.`);
    } catch {
      setNotice("Copy permission was denied. Select the report text to copy it manually.");
    }
  };

  return (
    <div className="shell">
      <nav className="rail">
        <div className="rail-brand"><Activity size={21} /><strong>Sync Debugger</strong></div>
        <a className="active" href="#incidents"><AlertTriangle size={18} /> Incidents</a>
        <a href="#timeline"><Clock3 size={18} /> Traces</a>
        <a href="#diagnosis"><Wrench size={18} /> Diagnoses</a>
      </nav>
      <header className="topbar">
        <span className="demo">Seeded demo</span>
        <button onClick={() => void reset()}><RefreshCw size={15} /> Reset data</button>
      </header>
      <aside className="incidents" id="incidents">
        <div className="panel-title"><h1>Incidents</h1><span>{filtered.length} traces</span></div>
        <div className="filters">
          <label>Severity<select value={severity} onChange={(event) => setSeverity(event.target.value)}>
            <option value="all">All severities</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select></label>
          <label>Source<select value={source} onChange={(event) => setSource(event.target.value)}>
            <option value="all">All sources</option><option value="api">API</option><option value="webhook">Webhook</option><option value="worker">Worker</option>
          </select></label>
        </div>
        <div className="incident-list">
          {filtered.map((incident) => (
            <button key={incident.traceId} className={`incident-row ${selected?.traceId === incident.traceId ? "selected" : ""}`} onClick={() => setSelectedTrace(incident.traceId)}>
              <span className={`severity-dot ${incident.severity}`} />
              <span><strong>{incident.clinicName}</strong><small>{incident.integration}</small><small>{new Date(incident.startedAt).toLocaleString()}</small></span>
              <span className={`severity-text ${incident.severity}`}>{incident.severity}</span>
            </button>
          ))}
        </div>
      </aside>
      {selected ? (
        <main className="main">
          <section className="trace-heading">
            <p className="eyebrow">Correlated trace</p>
            <h2>{selected.traceId}</h2>
            <div className="trace-meta">
              <span><small>Clinic</small>{selected.clinicName}</span>
              <span><small>Integration</small>{selected.integration}</span>
              <span><small>Started</small>{new Date(selected.startedAt).toLocaleString()}</span>
              <span><small>Status</small><b className={`status ${selected.status}`}>{selected.status}</b></span>
            </div>
          </section>
          <div className="investigation">
            <section className="timeline" id="timeline">
              <div className="subheading"><h3>Timeline</h3><span>{selected.events.length} events</span></div>
              {selected.events.map((event) => {
                const Icon = eventIcon(event);
                return (
                  <article className={`event ${event.outcome}`} key={event.id}>
                    <time>{new Date(event.occurredAt).toLocaleTimeString()}</time>
                    <span className={`source-icon ${event.source}`}><Icon size={14} /></span>
                    <div><strong>{event.action}</strong><small>{event.message}</small></div>
                    <span className="event-result">{event.statusCode ?? event.outcome}</span>
                    <span>{event.durationMs} ms</span>
                  </article>
                );
              })}
            </section>
            <aside className="diagnosis" id="diagnosis">
              <p className="eyebrow">Likely diagnosis</p>
              <div className="diagnosis-title"><h3>{selected.diagnosis.title}</h3><strong>{selected.diagnosis.confidence}%</strong></div>
              <p>{selected.diagnosis.summary}</p>
              <h4>Evidence</h4>
              <ul>{selected.diagnosis.evidence.map((item) => <li key={item}>{item}</li>)}</ul>
              <h4>Ruled out</h4>
              <ul className="ruled-out">{selected.diagnosis.ruledOut.map((item) => <li key={item}><CheckCircle2 size={14} /> {item}</li>)}</ul>
              <h4>Recommended next checks</h4>
              <ol>{selected.diagnosis.nextChecks.map((item) => <li key={item}>{item}</li>)}</ol>
            </aside>
          </div>
          <section className="reports">
            <div className="report-tabs">
              <button className={reportTab === "technical" ? "active" : ""} onClick={() => setReportTab("technical")}>Technical report</button>
              <button className={reportTab === "customer" ? "active" : ""} onClick={() => setReportTab("customer")}>Customer update</button>
              <button className="copy" onClick={() => void copyReport()}><Clipboard size={15} /> Copy report</button>
            </div>
            <pre>{reportTab === "technical" ? selected.technicalReport : selected.customerReport}</pre>
            <p className="notice" role="status">{notice}</p>
          </section>
        </main>
      ) : <main className="main empty">No incident matches the selected filters.</main>}
    </div>
  );
}

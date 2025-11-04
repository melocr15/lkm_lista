import React, { useState, useEffect } from "react";

// LKM Produção Lista - final stable version
// - Dark theme
// - Admin (admin / 123)
// - Create/edit/delete events
// - Per-event maxAttendees and closed flag
// - Add attendees (first + last name)
// - Remove attendees instantly
// - Copy PIX functionality (uses provided key 55795982890 by default)
// - No WhatsApp links
// - Payment prompt after finalizing names

export default function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const ADMIN_USER = "admin";
  const ADMIN_PASS = "123";

  const [events, setEvents] = useState(() => {
    try {
      const raw = localStorage.getItem("lkm_events_final");
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("lkm_events_final", JSON.stringify(events));
  }, [events]);

  // Event form state
  const [newEvent, setNewEvent] = useState({ id: null, title: "", date: "", price: "", pixKey: "55795982890", flyerDataUrl: null, maxAttendees: "", closed: false });
  const [selectedEventId, setSelectedEventId] = useState(events.length ? events[0].id : null);

  // Attendee form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  // UI
  const [searchTerm, setSearchTerm] = useState("");
  const [logoBroken, setLogoBroken] = useState(false);

  function resetNewEvent() {
    setNewEvent({ id: null, title: "", date: "", price: "", pixKey: "55795982890", flyerDataUrl: null, maxAttendees: "", closed: false });
  }

  function handleFlyerUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setNewEvent((s) => ({ ...s, flyerDataUrl: ev.target.result }));
    reader.readAsDataURL(file);
  }

  function saveEvent() {
    if (!newEvent.title.trim()) return alert("Informe um título para o evento");
    const payload = { ...newEvent };
    payload.maxAttendees = payload.maxAttendees ? Number(payload.maxAttendees) || 0 : 0;
    if (payload.id) {
      setEvents((prev) => prev.map((ev) => (ev.id === payload.id ? { ...ev, ...payload } : ev)));
    } else {
      const id = Date.now().toString();
      setEvents((prev) => [...prev, { ...payload, id, attendees: payload.attendees || [], closed: !!payload.closed }]);
      setSelectedEventId(id);
    }
    resetNewEvent();
  }

  function deleteEvent(id) {
    if (!confirm("Remover evento?")) return;
    setEvents((prev) => prev.filter((e) => e.id !== id));
    if (selectedEventId === id) setSelectedEventId(null);
  }

  function editEvent(id) {
    const ev = events.find((x) => x.id === id);
    if (!ev) return;
    setNewEvent({
      id: ev.id,
      title: ev.title || "",
      date: ev.date || "",
      price: ev.price || "",
      pixKey: ev.pixKey || "55795982890",
      flyerDataUrl: ev.flyerDataUrl || null,
      maxAttendees: ev.maxAttendees || "",
      closed: !!ev.closed,
    });
  }

  function adminLogout() {
    setIsAdmin(false);
    setLoginPass("");
    setLoginUser("");
  }

  function joinList(evId) {
    const ev = events.find((e) => e.id === evId);
    if (!ev) return alert("Evento não encontrado");
    if (ev.closed) return alert("As inscrições para este evento foram encerradas.");
    if (!firstName.trim() || !lastName.trim()) return alert("Preencha nome e sobrenome");

    // check limit
    const current = (ev.attendees || []).length;
    if (ev.maxAttendees && ev.maxAttendees > 0 && current >= ev.maxAttendees) {
      // close
      setEvents((prev) => prev.map((e) => (e.id === evId ? { ...e, closed: true } : e)));
      return alert("Limite de inscrições atingido — lista fechada.");
    }

    const attendee = { id: Date.now().toString(), firstName: firstName.trim(), lastName: lastName.trim(), joinedAt: new Date().toISOString(), paid: false };
    setEvents((prev) => prev.map((e) => (e.id === evId ? { ...e, attendees: [...(e.attendees || []), attendee] } : e)));

    // ask if wishes to add more
    const addMore = confirm("Deseja adicionar outro nome à lista?");
    if (!addMore) {
      setMessage("Nome concluído — Faça o pagamento ao organizador!");
    } else {
      setMessage("Nome adicionado — você pode adicionar outro.");
    }

    setFirstName("");
    setLastName("");
  }

  function removeAttendee(evId, attId) {
    setEvents((prev) => prev.map((e) => (e.id === evId ? { ...e, attendees: (e.attendees || []).filter((a) => a.id !== attId) } : e)));
  }

  function togglePayment(evId, attId) {
    setEvents((prev) => prev.map((e) => {
      if (e.id !== evId) return e;
      return { ...e, attendees: e.attendees.map((a) => (a.id === attId ? { ...a, paid: !a.paid } : a)) };
    }));
  }

  function toggleCloseEvent(evId) {
    setEvents((prev) => prev.map((e) => (e.id === evId ? { ...e, closed: !e.closed } : e)));
  }

  async function copyToClipboard(text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      alert("Não foi possível copiar a chave PIX.");
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    if (loginUser === ADMIN_USER && loginPass === ADMIN_PASS) {
      setIsAdmin(true);
      setLoginPass("");
      setLoginUser("");
    } else {
      alert("Credenciais inválidas");
    }
  }

  const logoUrl = "/lkm-logo.png"; // place logo in public/

  function Logo({ size = 48 }) {
    if (!logoBroken) {
      return (
        <img src={logoUrl} alt="LKM Produções" width={size} height={size} onError={() => setLogoBroken(true)} style={{ borderRadius: 8 }} />
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="LKM Produções">
        <rect width="100" height="100" rx="12" fill="#0f172a" />
        <text x="50" y="56" fontSize="28" fill="#F8FAFC" fontFamily="Arial" fontWeight="700" textAnchor="middle">LKM</text>
      </svg>
    );
  }

  function getCount(ev) {
    return (ev.attendees || []).length;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0b0f17', color: '#e6eef8', padding: 20, fontFamily: 'Inter, Roboto, Arial, sans-serif' }}>
      <div style={{ maxWidth: 980, margin: '0 auto' }}>
        <header style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Logo size={64} />
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>LKM Produção Lista</h1>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Sistema de lista para eventos</div>
              </div>
            </div>

            <div>
              {isAdmin ? (
                <button onClick={adminLogout} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 8, cursor: 'pointer' }}>Sair Admin</button>
              ) : (
                <details>
                  <summary style={{ background: '#0369a1', color: '#fff', padding: '8px 12px', borderRadius: 8, cursor: 'pointer' }}>Entrar como Admin</summary>
                  <form onSubmit={handleLogin} style={{ marginTop: 8, background: '#0f1724', padding: 12, borderRadius: 8 }}>
                    <div style={{ textAlign: 'center', marginBottom: 8 }}>
                      <Logo size={64} />
                      <div style={{ color: '#fff', fontWeight: 700, marginTop: 6 }}>LKM Admin</div>
                    </div>
                    <label style={{ display: 'block', color: '#cbd5e1', marginBottom: 6 }}>Usuário</label>
                    <input value={loginUser} onChange={(e) => setLoginUser(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #172033', background: '#0b1220', color: '#e6eef8', marginBottom: 8 }} />
                    <label style={{ display: 'block', color: '#cbd5e1', marginBottom: 6 }}>Senha</label>
                    <input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #172033', background: '#0b1220', color: '#e6eef8', marginBottom: 8 }} />
                    <button type="submit" style={{ width: '100%', padding: 10, borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', cursor: 'pointer' }}>Entrar</button>
                  </form>
                </details>
              )}
            </div>
          </div>
        </header>

        <main style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 18 }}>
          <section style={{ background: '#0b1220', padding: 16, borderRadius: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Eventos Disponíveis</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>LKM Produções</div>
                <div style={{ width: 40 }}><Logo size={40} /></div>
              </div>
            </div>

            {events.length === 0 && <p style={{ color: '#94a3b8' }}>Nenhum evento cadastrado — aguarde o administrador.</p>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {events.map((ev) => (
                <article key={ev.id} style={{ display: 'flex', gap: 12, padding: 12, borderRadius: 8, background: '#071022', border: '1px solid #122033' }}>
                  <div style={{ width: 96, height: 96, borderRadius: 6, overflow: 'hidden', background: '#0b1220', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {ev.flyerDataUrl ? <img src={ev.flyerDataUrl} alt={ev.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ color: '#7c8796', fontSize: 12 }}>Sem flyer</div>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{ev.title}</div>
                        <div style={{ fontSize: 12, color: '#94a3b8' }}>{ev.date || 'Data não informada'}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 14 }}><strong>{ev.price ? `R$ ${ev.price}` : 'Não definido'}</strong></div>
                        <div style={{ fontSize: 11, color: ev.closed ? '#ff6b6b' : '#94a3b8' }}>{ev.closed ? 'Inscrições encerradas' : `Vagas: ${getCount(ev)}${ev.maxAttendees ? ` / ${ev.maxAttendees}` : ''}`}</div>
                      </div>
                    </div>

                    <div style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
                      <label style={{ fontSize: 13 }}>Selecione para entrar na lista:</label>
                      <input type="radio" checked={selectedEventId === ev.id} onChange={() => setSelectedEventId(ev.id)} />
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div style={{ marginTop: 16, borderTop: '1px solid #122033', paddingTop: 12 }}>
              <h3 style={{ marginTop: 0 }}>Entrar na lista</h3>
              {selectedEventId ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
                  <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Nome" style={{ padding: 8, borderRadius: 6, border: '1px solid #172033', background: '#071022', color: '#e6eef8' }} />
                  <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Sobrenome" style={{ padding: 8, borderRadius: 6, border: '1px solid #172033', background: '#071022', color: '#e6eef8' }} />
                  <button onClick={() => joinList(selectedEventId)} style={{ background: '#0369a1', color: '#fff', padding: '8px 12px', borderRadius: 6, border: 'none', cursor: 'pointer' }}>Entrar</button>
                </div>
              ) : (
                <p style={{ color: '#94a3b8' }}>Selecione um evento acima para entrar na lista.</p>
              )}
              {message && <p style={{ color: '#4ade80', marginTop: 8 }}>{message}</p>}

              <div style={{ marginTop: 10 }}>
                {selectedEventId && (() => {
                  const ev = events.find((x) => x.id === selectedEventId);
                  if (!ev) return null;
                  const key = ev.pixKey || '55795982890';
                  return (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <div style={{ fontSize: 18, fontWeight: 700, color: '#22c55e' }}>PIX: {key}</div>
                      <button onClick={() => copyToClipboard(key)} style={{ padding: '8px 10px', borderRadius: 6, border: 'none', background: '#f59e0b', color: '#071022', cursor: 'pointer' }}>Copiar chave PIX</button>
                      {copied && <span style={{ color: '#60a5fa' }}>Chave copiada!</span>}
                    </div>
                  );
                })()}
              </div>
            </div>
          </section>

          <aside style={{ background: '#071022', padding: 16, borderRadius: 10 }}>
            <h3 style={{ marginTop: 0 }}>Painel Administrativo</h3>
            {!isAdmin && <div style={{ color: '#94a3b8', marginBottom: 12 }}>Faça login para criar e gerenciar eventos. <strong></strong> /  <strong></strong>)</div>}

            {isAdmin && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>Criar / Editar evento</div>
                  <input placeholder="Título" value={newEvent.title} onChange={(e) => setNewEvent((s) => ({ ...s, title: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8', marginTop: 8 }} />
                  <input placeholder="Data (opcional)" value={newEvent.date} onChange={(e) => setNewEvent((s) => ({ ...s, date: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8', marginTop: 8 }} />
                  <input placeholder="Preço (ex: 50.00)" value={newEvent.price} onChange={(e) => setNewEvent((s) => ({ ...s, price: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8', marginTop: 8 }} />
                  <input placeholder="Chave PIX (opcional)" value={newEvent.pixKey} onChange={(e) => setNewEvent((s) => ({ ...s, pixKey: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8', marginTop: 8 }} />
                  <input placeholder="Limite de inscritos (opcional)" value={newEvent.maxAttendees} onChange={(e) => setNewEvent((s) => ({ ...s, maxAttendees: e.target.value }))} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8', marginTop: 8 }} />
                  <label style={{ display: 'block', color: '#94a3b8', marginTop: 8 }}>Flyer (imagem)</label>
                  <input type="file" accept="image/*" onChange={handleFlyerUpload} />
                  {newEvent.flyerDataUrl && <img src={newEvent.flyerDataUrl} alt="preview" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 6, marginTop: 8 }} />}
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button onClick={saveEvent} style={{ background: '#16a34a', color: '#fff', padding: '8px 10px', borderRadius: 6, border: 'none' }}>Salvar</button>
                    <button onClick={resetNewEvent} style={{ background: 'transparent', color: '#94a3b8', padding: '8px 10px', borderRadius: 6, border: '1px solid #122033' }}>Cancelar</button>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontWeight: 700 }}>Eventos cadastrados</div>
                    <input placeholder="Pesquisar nome na lista..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8' }} />
                  </div>

                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {events.length === 0 && <div style={{ color: '#94a3b8' }}>Nenhum evento ainda.</div>}
                    {events.map((ev) => (
                      <div key={ev.id} style={{ padding: 10, borderRadius: 8, background: '#071022', border: '1px solid #122033' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <div>
                            <div style={{ fontWeight: 700 }}>{ev.title}</div>
                            <div style={{ fontSize: 12, color: '#94a3b8' }}>{ev.date}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <input value={ev.price || ''} onChange={(e) => changePrice(ev.id, e.target.value)} style={{ width: 80, padding: 6, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8' }} />
                            <input value={ev.pixKey || ''} onChange={(e) => changePix(ev.id, e.target.value)} placeholder="Pix" style={{ width: 140, padding: 6, borderRadius: 6, border: '1px solid #122033', background: '#0b1220', color: '#e6eef8' }} />
                            <button onClick={() => editEvent(ev.id)} style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid #203145', background: 'transparent', color: '#e6eef8' }}>Editar</button>
                            <button onClick={() => deleteEvent(ev.id)} style={{ padding: '6px 8px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff' }}>Remover</button>
                            <button onClick={() => toggleCloseEvent(ev.id)} style={{ padding: '6px 8px', borderRadius: 6, border: 'none', background: ev.closed ? '#94a3b8' : '#06b6d4', color: '#071022' }}>{ev.closed ? 'Abrir inscrições' : 'Fechar inscrições'}</button>
                          </div>
                        </div>

                        <details style={{ marginTop: 8 }}>
                          <summary style={{ color: '#94a3b8' }}>Ver inscritos ({(ev.attendees || []).length})</summary>
                          <div style={{ marginTop: 8 }}>
                            {(!ev.attendees || ev.attendees.length === 0) && <div style={{ color: '#94a3b8' }}>Sem inscritos ainda.</div>}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                              {(ev.attendees || [])
                                .filter((a) => `${a.firstName} ${a.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()))
                                .map((a) => (
                                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                      <div style={{ fontSize: 13 }}>{a.firstName} {a.lastName}</div>
                                      <div style={{ fontSize: 11, color: '#94a3b8' }}>{new Date(a.joinedAt).toLocaleString()}</div>
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                      <button onClick={() => togglePayment(ev.id, a.id)} style={{ padding: '6px 8px', borderRadius: 6, border: 'none', background: a.paid ? '#16a34a' : '#f59e0b', color: '#071022' }}>{a.paid ? 'Pago' : 'Não Pago'}</button>
                                      <button onClick={() => removeAttendee(ev.id, a.id)} style={{ padding: '6px 8px', borderRadius: 6, border: 'none', background: '#ef4444', color: '#fff' }}>Remover</button>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          </div>
                        </details>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </main>

        <footer style={{ marginTop: 22, textAlign: 'center', color: '#94a3b8' }}>Feito com ❤️ — LKM Produção Lista</footer>
      </div>
    </div>
  );
}

// Adressen till den egna förmedlingsservern (mappen relay/), t.ex. 'wss://spelhubben.exempel.workers.dev'.
// Med den kommer mobilerna in på alla nät, även mobildata. Tom = mobilerna ansluter bara direkt till datorn.
export const RELAY = 'wss://relay.spelhubben.workers.dev';

// Hjälper mobil och dator att hitta varandra när de ansluter direkt (WebRTC)
export const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };

const ids = process.argv.slice(2);
for (const id of ids) {
  try { const r = await fetch(`https://images.unsplash.com/${id}?w=200&q=40`, {method:"HEAD"}); console.log(r.status, id); }
  catch(e){ console.log("ERR", id, e.message); }
}

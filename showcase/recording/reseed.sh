# Fresh demo data for the recording: cooking theme, a Biology folder, three made-up chats.
B=http://127.0.0.1:8124/api
for i in $(seq 1 40); do curl -s -o /dev/null -w "%{http_code}" $B/health | grep -q 200 && break; sleep 1; done
curl -s -X PUT $B/settings -H "Content-Type: application/json" -d '{"learning":{"theme":"cooking"}}' -o /dev/null
curl -s -X POST $B/folders -H "Content-Type: application/json" -d '{"name":"Biology"}' -o /dev/null
for t in "Spanish verbs" "How the internet works" "Compound interest"; do
  curl -s -X POST $B/conversations -H "Content-Type: application/json" -d "{\"title\":\"$t\"}" -o /dev/null
done
c=$(curl -s $B/conversations | python -c "import json,sys;print([c['id'] for c in json.load(sys.stdin) if c['title']=='Compound interest'][0])")
curl -s -X PATCH $B/conversations/$c -H "Content-Type: application/json" -d '{"pinned":true}' -o /dev/null
echo seeded; curl -s $B/conversations | head -c 200

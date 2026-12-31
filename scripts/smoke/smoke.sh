#!/usr/bin/env bash
# Smoke test on an emulator: the title with the tavern in 3D, two evenings played (heroes fed, parties sent, the
# morning's news), the quest board, the map of the land, the tales and upgrades.
PKG=com.anuragstpl.tavernheroes
source "$(dirname "$0")/${SMOKE_HEAD:-head.sh}"
shot 01-title
connect
js "JSON.stringify({banner: getComputedStyle(document.documentElement).getPropertyValue('--banner'), top: getComputedStyle(document.documentElement).getPropertyValue('--top'), text: __g.text().slice(0,80), gl: !!document.createElement('canvas').getContext('webgl2')})"
js "(async()=>{ const r = await __g.auto(2, false, 300); return r.slice(0,300) })()"
shot 02-morning
js "(async()=>{ document.querySelector('.sheet-wrap .btn.primary')?.click(); await new Promise(r=>setTimeout(r,1500)); __eve.tab('quests'); await new Promise(r=>setTimeout(r,800)); return __g.text().slice(0,200) })()"
shot 03-board
js "(async()=>{ __g.go.map(); await new Promise(r=>setTimeout(r,10000)); return __g.text().slice(0,200) })()"
shot 04-map
js "(async()=>{ __g.go.tales(); await new Promise(r=>setTimeout(r,1500)); return __g.text().slice(0,200) })()"
shot 05-tales
js "(async()=>{ __g.go.upgrades(); await new Promise(r=>setTimeout(r,1500)); return __g.text().slice(0,200) })()"
shot 06-upgrades
js "(async()=>{ __g.go.title(); await new Promise(r=>setTimeout(r,5000)); return __g.text().slice(0,120) })()"
shot 07-title
finish

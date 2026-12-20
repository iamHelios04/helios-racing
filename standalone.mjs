// Single-file fallback for a Mac without a LAN. Inline Vite's own bundle.
import { build } from 'vite'
import { readFileSync,writeFileSync } from 'node:fs'
const {output}=await build({configFile:false,logLevel:'warn',build:{
  write:false,target:'es2020',chunkSizeWarningLimit:750,cssCodeSplit:false,
  rollupOptions:{input:'src/main.js',output:{format:'iife',inlineDynamicImports:true}}
}})
const js=output.find(asset=>asset.type==='chunk').code
const style=readFileSync('src/style.css','utf8')
const html=readFileSync('index.html','utf8')
  .replace('<link rel="stylesheet" href="/src/style.css">',()=>'<style>'+style+'</style>')
  .replace('<script type="module" src="/src/main.js"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
writeFileSync('Helios Racing.html',html)
console.log('Helios Racing.html is ready for Safari')

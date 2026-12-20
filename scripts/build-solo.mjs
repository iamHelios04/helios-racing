// Use the file-mode controls even over HTTPS on a static host without a relay.
import { build } from 'vite'
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const {output}=await build({configFile:false,define:{'location.protocol':JSON.stringify('file:')},logLevel:'warn',build:{
  write:false,target:'es2020',chunkSizeWarningLimit:750,cssCodeSplit:false,
  rollupOptions:{input:'src/main.js',output:{format:'iife',inlineDynamicImports:true}}
}})
const js=output.find(asset=>asset.type==='chunk').code
const style=readFileSync('src/style.css','utf8')
const html=readFileSync('index.html','utf8')
  .replace('<link rel="stylesheet" href="/src/style.css">',()=>'<style>'+style+'</style>')
  .replace('<script type="module" src="/src/main.js"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
const cwd='build-day/helios-racing/dist'
mkdirSync(cwd,{recursive:true})
writeFileSync(cwd+'/index.html',html)
const zip='../../Helios-Racing-Solo.zip'
execFileSync('zip',['-q','-X','-FS',zip,'index.html'],{cwd})
execFileSync('unzip',['-tq',zip],{cwd})
console.log('Verified build-day/Helios-Racing-Solo.zip')

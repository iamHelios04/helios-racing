export default {
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 750,
    rollupOptions: {input: ['index.html', 'controller.html']}
  }
}

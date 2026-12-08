import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const MIME_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.vtt': 'text/vtt',
}

function createLocalMediaMiddleware(mediaDir: string) {
  const rootDir = path.resolve(mediaDir)
  const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : rootDir + path.sep

  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url || ''
    if (!rawUrl.startsWith('/local-media/')) {
      return next()
    }

    const urlWithoutQuery = rawUrl.split('?')[0]
    let relPath: string
    try {
      relPath = decodeURIComponent(urlWithoutQuery.slice('/local-media/'.length))
    } catch {
      res.statusCode = 400
      res.end('Bad Request')
      return
    }

    const filePath = path.resolve(rootDir, relPath)
    if (!filePath.startsWith(rootPrefix)) {
      res.statusCode = 403
      res.end('Forbidden')
      return
    }

    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.statusCode = 404
        res.end('Not Found')
        return
      }

      const ext = path.extname(filePath).toLowerCase()
      const contentType = MIME_TYPES[ext] || 'application/octet-stream'
      const total = stat.size
      const range = req.headers.range

      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
        if (!match) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` })
          res.end()
          return
        }

        const start = match[1] ? parseInt(match[1], 10) : 0
        const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1

        if (isNaN(start) || isNaN(end) || start > end || start >= total) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` })
          res.end()
          return
        }

        const chunkSize = end - start + 1
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize,
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
        })

        if (req.method === 'HEAD') {
          res.end()
          return
        }

        const stream = fs.createReadStream(filePath, { start, end })
        stream.on('error', () => res.destroy())
        stream.pipe(res)
        return
      }

      res.writeHead(200, {
        'Accept-Ranges': 'bytes',
        'Content-Length': total,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      })

      if (req.method === 'HEAD') {
        res.end()
        return
      }

      const stream = fs.createReadStream(filePath)
      stream.on('error', () => res.destroy())
      stream.pipe(res)
    })
  }
}

function localMediaPlugin(mediaDir: string): Plugin {
  return {
    name: 'local-media-server',
    configureServer(server) {
      if (mediaDir && fs.existsSync(mediaDir)) {
        server.middlewares.use(createLocalMediaMiddleware(mediaDir))
      }
    },
    configurePreviewServer(server) {
      if (mediaDir && fs.existsSync(mediaDir)) {
        server.middlewares.use(createLocalMediaMiddleware(mediaDir))
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const localMediaDir = env.LOCAL_MEDIA_DIR || ''

  return {
    plugins: [
      localMediaPlugin(localMediaDir),
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['web-app-manifest-192x192.png', 'web-app-manifest-512x512.png'],
        workbox: {
          globIgnores: ['**/data/**'],
        },
        manifest: {
          id: 'bjj',
          name: 'BJJ Amigo',
          short_name: 'BJJ Amigo',
          description: 'A journal and technique tracker for Brazilian Jiu-Jitsu.',
          theme_color: '#ffffff',
          background_color: '#a02197',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          lang: 'en-US',
          dir: 'ltr',
          categories: ['sports', 'health', 'fitness'],
          icons: [
            {
              src: 'web-app-manifest-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'web-app-manifest-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
          ],
        },
      }),
    ],
    base: '/',
  }
})

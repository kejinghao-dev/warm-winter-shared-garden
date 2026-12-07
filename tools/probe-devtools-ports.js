const http = require('http')

const ports = [12657, 24327, 32123, 37605, 54954]

function probe(port) {
  return new Promise((resolve) => {
    const req = http.get({
      host: '127.0.0.1',
      port,
      path: '/updatePort?port=3799',
      timeout: 2500
    }, (res) => {
      let body = ''
      res.on('data', (chunk) => { body += chunk })
      res.on('end', () => resolve({ port, status: res.statusCode, body: body.slice(0, 200) }))
    })
    req.on('timeout', () => { req.destroy(new Error('timeout')) })
    req.on('error', (error) => resolve({ port, error: error.message }))
  })
}

Promise.all(ports.map(probe)).then((rows) => {
  rows.forEach((row) => console.log(JSON.stringify(row)))
})

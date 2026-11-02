import xss from 'xss'

export function sanitize(str) {
  if (typeof str !== 'string') return str
  return xss(str, {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style']
  })
}

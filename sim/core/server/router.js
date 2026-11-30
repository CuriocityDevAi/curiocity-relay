// 경로 매칭 — 'METHOD /path/:param' → handler
// createRouter(routes) → { match(method, path) }

export function createRouter(routes = {}) {
  // routes 를 파싱해 { method, pattern, keys, handler } 배열로 변환
  const compiled = Object.entries(routes).map(([signature, handler]) => {
    const spaceIdx = signature.indexOf(' ');
    const method = signature.slice(0, spaceIdx).toUpperCase();
    const pattern = signature.slice(spaceIdx + 1);
    const keys = [];
    // :param 을 캡처 그룹으로 변환
    const regexStr = pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&') // 특수문자 이스케이프 (: * 제외)
      .replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (_, key) => {
        keys.push(key);
        return '([^/]+)';
      });
    const regex = new RegExp('^' + regexStr + '(?:\\?.*)?$');
    return { method, regex, keys, handler };
  });

  function match(method, path) {
    const upper = method.toUpperCase();
    // 쿼리스트링 분리
    const [pathname, qs] = path.split('?');
    const query = {};
    if (qs) {
      for (const part of qs.split('&')) {
        const eq = part.indexOf('=');
        if (eq === -1) query[decodeURIComponent(part)] = '';
        else query[decodeURIComponent(part.slice(0, eq))] = decodeURIComponent(part.slice(eq + 1));
      }
    }
    for (const route of compiled) {
      if (route.method !== upper) continue;
      const m = pathname.match(route.regex);
      if (!m) continue;
      const params = {};
      route.keys.forEach((k, i) => { params[k] = m[i + 1]; });
      return { handler: route.handler, params, query };
    }
    return null;
  }

  return { match };
}

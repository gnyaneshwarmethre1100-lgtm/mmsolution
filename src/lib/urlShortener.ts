import {getPublicAppUrl} from './appUrl'
export function getCleanDisplayUrl(path='/'){
  return getPublicAppUrl(path).replace(/^https?:\/\//,'')
}
export async function getShortUrl(path='/'){
  const fullUrl=getPublicAppUrl(path)
  return {fullUrl,shortUrl:fullUrl,displayUrl:getCleanDisplayUrl(path)}
}

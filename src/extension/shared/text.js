export const normalize = text => String(text||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
// Prefer the Chinese meaning of a bilingual label: 学历 / Degree and 学位 / Degree are distinct.
export const primaryLabel=text=>{const s=String(text||'').trim();return /\p{Script=Han}/u.test(s)?s.replace(/\s*\/\s*[A-Za-z][\s\S]*$/u,'').trim():s;};
export const labelMeaning=text=>primaryLabel(String(text||'').replace(/\([^)]*(?:required|optional|必填|选填|非必填)[^)]*\)|（[^）]*(?:必填|选填|非必填)[^）]*）/gi,'').replace(/^\s*(?:\d+\s*[.、)）:]|[一二三四五六七八九十]+[、.])\s*/,'').replace(/^\s*(?:please\s+(?:enter|provide|select|choose)\s+(?:your\s+)?|your\s+|请输入|请填写|请选择)/i,'').replace(/(?:\s+(?:required|optional)|[（(](?:必填|选填)[）)])\s*$/i,'').trim());

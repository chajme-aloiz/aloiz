// AI občas napíše nejistotu česky („Chybí datum“), i když má rodič apku v jiném jazyce.
// Takovou krátkou větu apka i server nahradí vlastním přeloženým textem review.noDate.
export const isNoDateCs = s => /^chybí (přesné |přesný |konkrétní )?(datum|den|termín)[.!]?$/i.test(String(s || "").trim());

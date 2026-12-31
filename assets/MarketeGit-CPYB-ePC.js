import{d as e,u as t}from"./index-wivWU-Vj.js";import{i as n,n as r,t as i}from"./market-CDYBFN3X.js";var a=`/*
 * Şok sepet yardımcısı (D181). Kukit'te çalışmaz: metni kopyalanıp Safari'de yer imi olarak saklanır, kişi Şok'un
 * sitesinde kendi oturumu açıkken dokunur. Panodaki sepet kodunu okur, ürünleri o hesabın sepetine koyar.
 * Şifre, hesap ve sepet bilgisi Kukit'e ya da başka yere gitmez; istekler yalnız açık olan Şok sitesine yapılır.
 * Sipariş vermez, ürün silmez, sepette olanın miktarını azaltmaz. Yorumlar yalnız bu biçimde yazılır (yardimciAdresi siler).
 */
(function () {
  var ID = 'kukit-sepet',
    eski = document.getElementById(ID);
  if (eski) eski.remove();
  if (!/(^|\\.)sokmarket\\.com\\.tr$/.test(location.hostname)) {
    alert('Önce Şok’un sitesini aç');
    return;
  }
  function el(ad, stil, yazi) {
    var e = document.createElement(ad);
    e.style.cssText =
      'all:initial;display:block;box-sizing:border-box;font:16px/1.4 -apple-system,system-ui,sans-serif;color:#1c1c1e;' +
      stil;
    if (yazi) e.textContent = yazi;
    return e;
  }
  var kutu = el(
    'div',
    'position:fixed;left:12px;right:12px;bottom:24px;max-width:440px;margin:0 auto;z-index:2147483647;background:#fff;border-radius:22px;padding:18px;box-shadow:0 8px 40px rgba(0,0,0,.35);max-height:70vh;overflow:auto',
  );
  kutu.id = ID;
  kutu.setAttribute('role', 'dialog');
  kutu.setAttribute('aria-label', 'Kukit sepeti');
  var baslik = el('div', 'font-weight:700;font-size:18px', 'Kukit sepetin'),
    durum = el(
      'div',
      'margin:6px 0 12px;white-space:pre-line',
      'Kukit’te kopyaladığın sepet buraya eklenecek. Sipariş verilmez.',
    ),
    alan = el(
      'textarea',
      'display:none;width:100%;height:70px;border:1px solid #c7c7cc;border-radius:12px;padding:10px;margin-bottom:10px;font-size:16px',
    ),
    dugme = el(
      'button',
      'width:100%;min-height:48px;border-radius:24px;background:#1b7f43;color:#fff;font-weight:600;text-align:center;cursor:pointer',
      'Yapıştır ve sepete ekle',
    ),
    kapat = el(
      'button',
      'width:100%;min-height:44px;margin-top:6px;color:#1b7f43;text-align:center;cursor:pointer',
      'Kapat',
    );
  durum.setAttribute('role', 'status');
  alan.setAttribute('aria-label', 'Sepet kodu');
  [baslik, durum, alan, dugme, kapat].forEach(function (e) {
    kutu.appendChild(e);
  });
  document.body.appendChild(kutu);
  var dur = false;
  kapat.onclick = function () {
    dur = true;
    kutu.remove();
  };
  function cerez(n) {
    var m = document.cookie.split('; ').find(function (x) {
      return x.indexOf(n + '=') == 0;
    });
    return m ? decodeURIComponent(m.slice(n.length + 1)) : '';
  }
  function bekle(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }
  async function istek(yol, govde) {
    var h = { 'Content-Type': 'application/json' };
    [
      'X-Ecommerce-Deviceid',
      'X-Ecommerce-Sid',
      'X-Platform',
      'X-Service-Type',
      'X-Store-Id',
    ].forEach(function (n) {
      if (cerez(n)) h[n] = cerez(n);
    });
    var r = await fetch(yol, {
        method: govde ? 'POST' : 'GET',
        credentials: 'include',
        cache: 'no-cache',
        headers: h,
        body: govde ? JSON.stringify(govde) : undefined,
      }),
      j = await r.json().catch(function () {
        return null;
      });
    if (r.ok) return j;
    var e = Error(
      (j && ((j.errors && j.errors[0] && j.errors[0].message) || j.message)) ||
        'Şok yanıt vermedi (' + r.status + ')',
    );
    e.durum = r.status;
    throw e;
  }
  function oku(t) {
    var m = /KUKIT1:([\\d.*;]+)/.exec(t || '');
    return m
      ? m[1]
          .split(';')
          .map(function (x) {
            return x.split('*').map(Number);
          })
          .filter(function (x) {
            return x[0] > 0 && x[1] > 0;
          })
          .slice(0, 80)
      : [];
  }
  async function sepet(adres) {
    var j = await istek('/api/v2/carts/cart-summary', {
        addressId: adres,
        bagType: localStorage.getItem('selectedBagType') || undefined,
      }),
      o = {};
    ((j && j.cartItems) || []).forEach(function (x) {
      o[x.skuOfferId] = +x.quantity || 0;
    });
    return o;
  }
  dugme.onclick = async function () {
    var L = oku(alan.value);
    if (!L.length)
      try {
        L = oku(await navigator.clipboard.readText());
      } catch (e) {
        L = [];
      }
    if (!L.length) {
      alan.style.display = 'block';
      durum.textContent =
        'Sepet kodu bulunamadı. Kukit’te “Şok sepetimi hazırla”ya bas, sonra kodu buraya yapıştır.';
      return;
    }
    var adres = localStorage.getItem('selectedAddressId');
    if (!adres) {
      durum.textContent = 'Önce Şok’a giriş yapıp teslimat adresini seç, sonra yeniden dokun.';
      return;
    }
    if (/"orderActive":true/.test(cerez('additional-order'))) {
      durum.textContent =
        'Şu an verilmiş bir siparişine ürün ekliyorsun. Önce onu bitir, sonra yeniden dokun.';
      return;
    }
    dugme.style.display = alan.style.display = 'none';
    var koyulan = [],
      vardi = 0,
      olmadi = [];
    try {
      var once = await sepet(adres);
      for (var i = 0; i < L.length && !dur; i++) {
        durum.textContent = 'Ekleniyor: ' + (i + 1) + ' / ' + L.length;
        var ad = 'Ürün ' + L[i][0];
        try {
          var u = await istek('/api/v2/sku-offer-detail/' + L[i][0]),
            c = (u.sku && u.sku.cartQuantity) || {},
            adim = c.increment || 1,
            k = Math.max(c.minimum || adim, Math.ceil(L[i][1] / adim - 1e-6) * adim);
          ad = (u.product && u.product.name) || ad;
          if (!u.hasStock) throw Error('stokta yok');
          var az = c.maximum && k > c.maximum;
          if (az) k = c.maximum;
          if ((once[u.id] || 0) >= k) vardi++;
          else {
            var g = { quantity: +k.toFixed(3), skuOfferId: u.id, addressId: adres };
            if (u.hotProductId) g.productType = 'HOT';
            await istek('/api/v1/carts', g);
            koyulan.push([u.id, ad]);
          }
          if (az)
            olmadi.push(ad + ': en çok ' + String(c.maximum).replace('.', ',') + ' alınabiliyor');
        } catch (e) {
          if (e.durum == 401 || e.durum == 403) throw e;
          olmadi.push(ad + ': ' + e.message);
        }
        await bekle(350);
      }
      var son = await sepet(adres);
      koyulan = koyulan.filter(function (x) {
        if (son[x[0]]) return true;
        olmadi.push(x[1] + ': sepete girmedi');
      });
      baslik.textContent = koyulan.length || vardi ? 'Sepetin hazır' : 'Sepete eklenemedi';
      durum.textContent =
        koyulan.length +
        ' ürün eklendi.' +
        (vardi ? '\\n' + vardi + ' ürün zaten sepetindeydi.' : '') +
        (olmadi.length ? '\\n\\nKontrol et:\\n' + olmadi.join('\\n') : '') +
        '\\n\\nŞimdi Cepte Şok uygulamasını aç, sepetini kontrol edip siparişini ver.';
    } catch (e) {
      baslik.textContent = 'Yarım kaldı';
      durum.textContent =
        (e.durum == 401 || e.durum == 403 ? 'Şok’a giriş yapman gerekiyor.' : e.message) +
        (koyulan.length
          ? '\\n' + koyulan.length + ' ürün eklenmişti, yeniden dokununca kaldığı yerden sürer.'
          : '');
      dugme.style.display = 'block';
    }
  };
})();
`,o=()=>window.KUKIT_SOK??!!{name:`Kukit`,version:`1.1.0`,email:`destek@kukitapp.com`,adres:`app.kukitapp.com`,build:`202612311746`,test:!0}.test,s=()=>`javascript:`+encodeURIComponent(a.replace(/\/\*[\s\S]*?\*\//g,``).replace(/\n\s*/g,`
`).trim());function c(e){let t=new Map;for(let{secim:n}of e.L)for(let{urun:e,k:r}of n?.L||[]){let n=/-p-(\d+)/.exec(e.y||``)?.[1];n&&t.set(n,(t.get(n)||0)+r)}return t.size?`KUKIT1:`+[...t].map(([e,t])=>`${e}*${t}`).join(`;`):``}var l=`www.sokmarket.com.tr/`;function u(){/iPhone|iPad/.test(navigator.userAgent)?location.href=`x-safari-https://`+l:window.open(`https://`+l,`_blank`,`noopener`)}var d=e();function f({s:e}){let a=e.market,l=a.id==`s`&&o()?c(e):``,f=(t=!1)=>{let n=t?l:r(e),i=copyNow(n);try{t?u():window.open(mktUrl(a.id),`_blank`,`noopener`)}catch{}shut(),siparisVer(a.id,e.L.map(({x:e,secim:t})=>t?{...e,paket:t.q}:e)),i||showText(n)};return(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(`p`,{className:`dice-t`,children:`Sepetini ${a.yone} götürelim mi?`}),(0,d.jsx)(`p`,{className:`mut dice-s`,children:l?`Şok’un sitesi Safari’de açılır. Kukit yer imine dokun, ürünler sepetine eklensin. Sonra Cepte Şok uygulamasında sepetin hazır. Ödeme ve sipariş onayı orada.`:`${e.L.length} ürün kopyalanacak ve ${a.ad} açılacak. ${a.adim} Ödeme ve sipariş onayı orada.`}),(0,d.jsxs)(`details`,{className:`mkt-sepet`,children:[(0,d.jsxs)(`summary`,{children:[(0,d.jsx)(`b`,{children:`Sepette ne var?`}),e.fiyat?(0,d.jsx)(`b`,{className:`num`,children:n(e.fiyat.tutar)}):null]}),(0,d.jsx)(`ul`,{children:e.L.map(e=>(0,d.jsxs)(`li`,{children:[(0,d.jsx)(`span`,{children:i(e).map(e=>(0,d.jsx)(`span`,{children:e},e))}),e.secim?(0,d.jsx)(`span`,{className:`num`,children:n(e.secim.tutar)}):null]},e.x.n))})]}),l?(0,d.jsxs)(d.Fragment,{children:[(0,d.jsxs)(`details`,{className:`mkt-sepet`,children:[(0,d.jsx)(`summary`,{children:(0,d.jsx)(`b`,{children:`İlk kez mi? Yer imini kur`})}),(0,d.jsxs)(`ol`,{className:`mkt-kur`,children:[(0,d.jsx)(`li`,{children:(0,d.jsx)(t,{className:`b g s`,onClick:()=>{let e=s();copyNow(e)?alert(`✓ Kopyalandı`):showText(e)},children:`Yer imini kopyala`})}),(0,d.jsx)(`li`,{children:`Safari’de herhangi bir sayfayı yer imlerine ekle, adını Kukit yap.`}),(0,d.jsx)(`li`,{children:`Yer imlerinde Düzenle’ye bas, Kukit’in adresini silip kopyaladığını yapıştır.`}),(0,d.jsx)(`li`,{children:`Safari’de sokmarket.com.tr’yi aç, giriş yap ve teslimat adresini seç.`})]})]}),(0,d.jsx)(t,{className:`b big`,onClick:()=>f(!0),children:`Şok sepetimi hazırla`})]}):null,(0,d.jsx)(t,{className:l?`b g`:`b big`,style:l?{width:`100%`,marginTop:8}:void 0,onClick:()=>f(),children:`Sepeti kopyala ve ${a.yone} git`}),(0,d.jsx)(t,{className:`b g`,style:{width:`100%`,marginTop:8},onClick:()=>shut(),children:`Vazgeç`}),(0,d.jsx)(`p`,{className:`mut mkt-not`,children:`2 saat sonra siparişin geldi mi diye sorarız.`})]})}export{f as default};
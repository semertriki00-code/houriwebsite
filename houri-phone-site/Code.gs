/**
 * Houri Phone - réception des commandes par e-mail
 *
 * 1. Allez sur script.google.com > Nouveau projet, collez ce code (remplacez tout).
 * 2. Exécutez la fonction "test" une fois et autorisez l'accès (Gmail).
 * 3. Déployer > Nouveau déploiement > type "Application Web"
 *      Exécuter en tant que : Moi
 *      Qui a accès : Tout le monde
 * 4. Copiez l'URL qui se termine par /exec et collez-la dans le site (variable ORDER_URL).
 * 5. À chaque modification de ce code : Déployer > Gérer les déploiements > Modifier > Nouvelle version.
 */

// Les commandes arrivent sur le Gmail du compte qui possède ce script.
// Pour recevoir sur une autre adresse, remplacez par : const TO = 'adresse@exemple.com';
const TO = 'semertriki01@gmail.com';
const SHOP = 'Houri Phone';

function doGet() {
  return ContentService.createTextOutput(SHOP + ' : le script fonctionne.');
}

function doPost(e) {
  try {
    const o = JSON.parse(e.postData.contents);
    const c = o.customer || {};
    const items = (o.items || []).slice(0, 50);
    const delivery = Math.max(0, Number(o.delivery) || 0);
    if (!c.nom || !c.prenom || !c.telephone || !c.adresse || !items.length) {
      throw new Error('Commande incomplète');
    }

    const inline = {};
    let total = 0;
    let rows = '';
    let text = 'Nouvelle commande ' + SHOP + '\n\n' +
      'Client : ' + c.prenom + ' ' + c.nom + '\n' +
      'Téléphone : ' + c.telephone + '\n' +
      'Adresse : ' + c.adresse + '\n\n';

    items.forEach(function (it, i) {
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const price = Number(it.price) || 0;
      const line = qty * price;
      total += line;

      let img = '';
      const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(it.img || '');
      if (m) {
        const cid = 'item' + i;
        inline[cid] = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], cid + '.jpg');
        img = '<img src="cid:' + cid + '" width="72" style="border-radius:6px;display:block">';
      }

      const name = esc_(it.name) + (it.color ? ' <b>(' + esc_(it.color) + ')</b>' : '');
      rows += '<tr>' +
        '<td style="padding:8px;border-bottom:1px solid #eee">' + img + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #eee">' + name + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #eee;text-align:center">x' + qty + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">' + line + ' DT</td>' +
        '</tr>';
      text += '- ' + it.name + (it.color ? ' (' + it.color + ')' : '') + ' x' + qty + ' = ' + line + ' DT\n';
    });
    const grand = total + delivery;
    text += '\nSous-total : ' + total + ' DT\nLivraison : ' + (delivery > 0 ? delivery + ' DT' : 'Gratuite') + '\nTotal : ' + grand + ' DT\n';

    const html =
      '<div style="font-family:Arial,sans-serif;max-width:560px">' +
      '<h2 style="margin:0 0 12px;color:#b82e2e">Nouvelle commande ' + SHOP + '</h2>' +
      '<p style="margin:0 0 16px;line-height:1.6">' +
      '<b>Client :</b> ' + esc_(c.prenom) + ' ' + esc_(c.nom) + '<br>' +
      '<b>Téléphone :</b> ' + esc_(c.telephone) + '<br>' +
      '<b>Adresse :</b> ' + esc_(c.adresse) + '</p>' +
      '<table style="border-collapse:collapse;width:100%">' + rows + '</table>' +
      '<p style="text-align:right;margin:8px 0 0">Sous-total : ' + total + ' DT<br>Livraison : ' + (delivery > 0 ? delivery + ' DT' : 'Gratuite') + '</p>' +
      '<p style="font-size:18px;text-align:right;margin:6px 0"><b>Total : ' + grand + ' DT</b></p>' +
      '</div>';

    MailApp.sendEmail({
      to: TO,
      subject: 'Commande ' + SHOP + ' - ' + c.prenom + ' ' + c.nom + ' - ' + grand + ' DT',
      body: text,
      htmlBody: html,
      inlineImages: inline,
      name: SHOP
    });
    return ContentService.createTextOutput('OK');
  } catch (err) {
    return ContentService.createTextOutput('ERREUR : ' + err.message);
  }
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
  });
}

// Test : exécutez cette fonction dans l'éditeur pour autoriser Gmail et recevoir un e-mail d'essai.
function test() {
  const fake = {
    customer: { nom: 'Test', prenom: 'Client', telephone: '20123456', adresse: '1 rue de test, Tunis' },
    items: [{ name: 'Produit d\'essai', color: 'Noir', qty: 2, price: 75, img: '' }]
  };
  Logger.log(doPost({ postData: { contents: JSON.stringify(fake) } }).getContent());
}

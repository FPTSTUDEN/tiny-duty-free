/* The back of each pack in store-b.html: what the store's own facts (S and KINDS) don't already say, plus everything the simple front left out.
   what: plain words. how: steps. more: extra lines for the contents table. warn: small print. fun: jokes and serving ideas. art: extra drawing or code.
   A line written 'jp|en' shows both. */
const BACKS = {
'05-anime-drink': {
  what: 'A can for code that has to start right now. You write a small piece of code and Cloudflare runs it for you.',
  how: ['Give Workers your code.', 'Someone asks for your page or data.', 'It starts almost at once, in cities such as 東京, 大阪, ロンドン and サンパウロ.'],
  fun: ['いつもの朝：45分|usual morning: 45 minutes', 'この一缶：0ms|this can: 0ms', '起動、完了！|Booted!', 'BOOT!', '内容量 250ml|250ml can'] },
'02-energy-drink': {
  what: 'The classic can. Code that has no warm-up to sit through before it runs.',
  how: ['Give Workers your code.', 'A request comes in.', 'It runs right away, at the edge: in cities around the world.'],
  fun: ['眠気にウォームアップはいりません。|No warm-up for sleepiness.', '瞬間起動|instant boot', '炭酸飲料 250ml|soda', '世界中のエッジで冷やしました|chilled at the edge'] },
'09b-soda-ice': {
  what: 'A twin ice for your data: one half can nap while a copy wakes up. Neon is a database that sleeps when you are not using it.',
  how: ['⑂ branch：データごと、ぱきっと複製|branch: snap off a copy, data and all', '● main味 stays as it is while you try things on the branch.', '⟲ restore：溶ける前に巻き戻し|restore: rewind before it melts', '5分使わないと、凍って眠る。呼べば、一瞬で起きる。|Sleeps after 5 idle minutes. Wakes in under a second.'],
  fun: ['main：zzz…|asleep', 'branch：起きた！|awake'] },
'28-resend-letter-senbei': {
  what: 'アプリから、受信箱まで、ひとっ飛び。|Email from your app, straight to their inbox.',
  how: ['Write who it is from, who it is to, the subject and the body.', 'Your app calls Resend once.', 'The letter flies to their inbox.'],
  art: '<p>焼きかたは、これだけ。<span class="e" lang="en">The whole recipe.</span></p><pre>resend.emails.send({\n  from, to,\n  subject, html\n})</pre>',
  more: ['1日100通まで|up to 100 a day'],
  warn: ['今日の101枚目は、戻ります。|Today’s 101st comes straight back.'],
  fun: ['ご注文、確認！|Order confirmed!', 'キャッチ！|Catch!', 'カード不要|no card'] },
'14d-groq-one-second-wall': {
  what: 'オープンなAIモデルを、爆速で動かすAPI。|An API: your app sends a question to an open AI model and gets the answer back, very fast.',
  how: ['日本で一番高い山は？|What’s the tallest mountain in Japan?', 'まだ質問中ですが、AIの答え：富士山。|Still typing the question. The AI’s answer: Mount Fuji.', 'この壁、ぜんぶで1秒ぶん。|This whole wall is one second. 1 tile = 1 token.'],
  more: ['1,000 トークン／秒|tokens a second, GPT-OSS 20B, approx.', 'GPT-OSS味 · Llama味 · Whisper味|flavors: pick an open model'],
  warn: ['飲みすぎると「429」|Too many at once? Error 429: wait a bit.'],
  fun: ['答え、もう出てます。|Your answer is already here.', '無料枠あり・カード不要|Free tier, no card'] },
'22b-cloudwatch-watched-milk': {
  what: '目を離した三秒を、見ています。|The three seconds you look away? Watched.',
  how: ['Your app writes a log, like a note for each minute, from 7:00 to 7:03. The chart climbs past 50.', 'You draw a line. この線を越えたら、鳴る。|Cross this line, it whistles: ピーッ！', '火も止められます。|It can turn off the stove, too.', 'An alarm is in one of three states: 正常 OK, 警報 ALARM, or データ不足 INSUFFICIENT DATA: no milk.'],
  art: '<p>鍋ログ LOG</p><pre>7:01 ぬるい\n7:02 まだ平気\n7:03 あ</pre><p class="e" lang="en">lukewarm / still fine / oh</p>',
  more: ['＋カスタム指標 10 · アラーム 10|custom metrics and standard alarms', '有効期限 ずっと|VALID THRU: ALWAYS'],
  fun: ['あと一本だけ。|Just one more video.'] },
'16d-dynamodb-tin-wall': {
  what: 'A wall of labeled tins. Each tin is one record, and its label is the key.',
  how: ['The tins are labeled like user#1, order#7 or cart#3.', '鍵、お持ちですか？|Did you bring your key?', 'Ask for one key: GetItem("user#42")', '数ミリ秒で、これ。|This, in milliseconds: the one tin opens.', '中の項目は、缶ごとに自由。|Each tin can hold different fields.'],
  art: '<p>出てきた記録<span class="e" lang="en">the record</span></p><pre>name:   "Hana"\npoints: 320\nsnack:  "tea"</pre>',
  more: ['＋毎秒 書き25・読み25 まで無料|+ 25 small writes and 25 reads a second', 'プロビジョンド · Standard|provisioned mode, per Region', '有効期限 ずっと|VALID THRU: ALWAYS'],
  warn: ['鍵なし？ 全部開けて探す。|No key? Open every tin (a Scan).'] },
'24b-xray-see-through-saba': {
  what: '食べる前に、つまる骨がわかる。|Find the bone before it sticks.',
  how: ['背骨は、リクエストの通り道。|The spine is one request’s path.', 'Each bone is a service it called, with the time it took.', 'のみこんだ小魚の骨も、写ります。|Calls inside calls show up too.', 'つまったの、これ。|This one. 2,140 ms of it.'],
  art: '<table><tr><th>API<th>Lambda<th>DynamoDB<th>S3<th>SNS<tr><td>12ms<td>38ms<td><b>2,140ms</b><td>21ms<td>9ms</table>',
  more: ['100,000 件／月 記録無料|traces recorded a month', '＋1,000,000件／月 見返し無料|traces retrieved or scanned', '有効期限 ずっと|VALID THRU: ALWAYS'],
  warn: ['フィルムは30日保管|Films are kept for 30 days.'],
  fun: ['鯖（さば）＝サーバー|mackerel = saba = “server” slang'] },
'18b-cloudfront-corn-soup': {
  what: 'The same soup auntie in every neighborhood, so nobody has to walk to the factory. The factory is your own server.',
  how: ['工場は遠いから、仕入れはたまに。|Far away, so she restocks only now and then.', 'She keeps copies close by: サンパウロ, ロンドン, 東京, ムンバイ, シドニー.', 'A visitor gets theirs from the nearest one.', '工場まで 9,000km。おばちゃんまで、30歩。|Factory: 9,000 km. Auntie: 30 steps.'],
  more: ['転送／月 無料|data out to the internet', '＋1,000万リクエスト／月|10M requests, pay-as-you-go plan', '有効期限 ずっと|VALID THRU: ALWAYS'],
  fun: ['なぜか、どの街にもいる。|Somehow, in every town.', 'はい、いつもの。|Your usual, dear.', '一人じゃないの？|Wait, how many of you?'] },
};

/* One layout for every back. */
const bi = (s) => { const [a, b] = s.split('|'); return b ? `${a}<span class="e" lang="en">${b}</span>` : `<span${/[぀-ヿ一-鿿]/.test(a) ? '' : ' lang="en"'}>${a}</span>`; };
const list = (tag, a) => `<${tag}>${a.map((s) => `<li>${bi(s)}</li>`).join('')}</${tag}>`;
const part = (title, html) => html ? `<h3 lang="en">${title}</h3>${html}` : '';
const backTop = ({ what, how, art }) => `<p class="what">${bi(what)}</p>${part('How it works', list('ol', how))}${art || ''}<h3 lang="en">Contents</h3>`;
const backMore = ({ more }) => more ? list('ul', more) : '';
const backEnd = ({ warn, fun }) => `${part('Watch out', warn ? list('ul', warn) : '')}${part('For fun', fun ? list('ul', fun) : '')}`;

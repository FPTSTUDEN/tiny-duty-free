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
'06-anime-bento': {
  what: '「そのお弁当、あなたの行？」|“Is that lunch in your row?” Each dish is a row in a table, and each row has an owner.',
  how: ['Your lunches go in one shared table.', 'ポリシー：食べる人.id = おかず.owner_id|Policy: you see only your own dishes.', 'RLS有効|RLS on. RLS means row level security.', 'Reach for someone else’s dish and it stays hidden.'],
  art: '<table><tr><th>id<th>おかず<th>持ち主<tr><td>1<td>鮭の塩焼き <span lang="en">salmon</span><td>あなた<tr><td>2<td>玉子焼き <span lang="en">omelette</span><td>あなた<tr><td>3<td>唐揚げ <span lang="en">chicken</span><td>あなた<tr><td>4<td>▒▒▒▒<td>閲覧不可 <span lang="en">hidden</span></table>',
  warn: ['7日放置で一時停止|idle 7 days: paused'],
  fun: ['行がちがう！|Not your row!', '4 閲覧不可|hidden'] },
'03-bento': {
  what: 'A regular lunch box that is really a table: one dish per row, and you may only eat your own.',
  how: ['Your lunches go in one shared table.', 'ポリシー：食べる人.id = おかず.owner_id|eat only what you own', 'RLS 有効|RLS on. RLS means row level security.'],
  art: '<table><tr><th>id<th>おかず<th>持ち主<tr><td>1<td>鮭の塩焼き <span lang="en">salmon</span><td>あなたの行 <span lang="en">your row</span><tr><td>2<td>玉子焼き <span lang="en">omelette</span><td>あなたの行<tr><td>3<td>唐揚げ <span lang="en">fried chicken</span><td>あなたの行<tr><td>4<td>▒▒▒▒▒<td>他の人の行（閲覧不可） <span lang="en">hidden</span></table>',
  warn: ['7日間放置すると一時停止します|pauses after 7 idle days'],
  fun: ['自分の行だけ、お召し上がりください。|Enjoy only your row.'] },
'08b-build-ramen': {
  what: 'Three-minute ramen that runs your checks: it tastes the soup before serving, and ships only when the test passes.',
  how: ['GitHub Actions 特製 · on: お腹が空いたら|Pick what starts it. Here: when you get hungry.', 'お湯を注ぐ|checkout · 0:05', '麺をほぐす|install · 1:10', '味見する|test · 2:30', 'できあがり！|deploy · 3:00'],
  fun: ['テスト、合格！|Test passed!', '赤くなったら、もう一杯！|Build turned red? Have another cup.', 'free-tier soy sauce', '三分ビルド：3:00|3-Minute Build'] },
'07b-drop-onigiri': {
  what: 'A rice ball that turns the folder you drop on it into a live website.',
  how: ['Open app.netlify.com/drop', 'ここにドロップ！|drop your folder here', 'すぐ、にぎりたて。|out comes a live site: ✓ 公開！ your-onigiri.netlify.app'],
  art: '<p>具だくさん。<span class="e" lang="en">There’s more inside than drag and drop.</span></p><ul><li>ひとくち試食<span class="e" lang="en">Deploy Previews: a taster link for every PR*</span></li><li>前の味に戻す<span class="e" lang="en">Instant rollback: back to an earlier deploy</span></li><li>注文票つき<span class="e" lang="en">Forms: collect replies, no backend</span></li><li>厨房おまかせ<span class="e" lang="en">Functions: server code, no server</span></li><li>自動で包装<span class="e" lang="en">Free HTTPS: certificate made for you</span></li><li>世界中へ配達<span class="e" lang="en">Global CDN: served close to visitors</span></li></ul>',
  warn: ['*試食は Git 連携が必要|*Deploy Previews need a connected Git repo.', '*needs a connected Git repo'] },
'26b-render-giant-cup': {
  what: 'コードを注ぐだけ。|Just add code. A giant cup that turns your code into a running server.',
  how: ['コードを注ぐ|git push your code', '待つ|wait', '給仕、参上|your server, live'],
  art: '<pre>app.get(\'/\', "hi")</pre>',
  more: ['Node味 · Python味 · Ruby味|Go味 · Rust味 · Docker味: six flavors and more'],
  warn: ['15分ヒマだと、寝ます。|Naps after 15 quiet minutes.', '寝起き 約1分|Wakes in about 1 min.', '寝る前のことは、忘れます。|Files don’t survive a nap.'],
  fun: ['…いらっしゃい、ませ…|W-welcome… in…', 'your code', '750 free hours a month · no card カード不要'] },
'23b-eventbridge-scheduler-ekiben': {
  what: 'A boxed-lunch train that leaves by the timetable. You write the times, and it starts your jobs.',
  how: ['Write a time: once, or on repeat.', 'Choose where it goes, such as Lambda or SQS.', '発車ボタンは、誰も押しません。|Nobody presses the button.'],
  art: '<table><tr><th>発車<br>Departs<th>種別<br>Type<th>行先<br>For<th>備考<br>Notes<tr><td>9:00<td>毎日 daily<td>Lambda<td>定刻 on time<tr><td>5分ごと<td>環状 every 5 min<td>SQS<td>まわり続けます round and round<tr><td>12/31 23:59<td>臨時 one time only<td>SNS<td>一度きりの運転 runs just once<tr><td>9:00 NY<td>現地時刻 New York time<td>Step Functions<td>夏時間も対応 handles DST<tr><td>15:00ごろ<td>ゆったり flexible<td>Lambda<td>15分以内に発車 within 15 min</table>',
  more: ['14,000,000 回／月 無料|invocations a month', '毎月 改正|A NEW TIMETABLE MONTHLY'],
  warn: ['届かなければ、もう一度走ります。|Not delivered? It runs again.', '使わなかった分は、くりこせません|unused trips do not roll over'],
  fun: ['ご本人は、寝ていて大丈夫です。|You can stay in bed.'] },
'15b-lambda-skewer': {
  what: 'A lamb skewer stall with one grill per call. It stays cold when nobody calls.',
  how: ['待機 ¥0|Waiting costs ¥0.', '1回呼ぶ|Call once and one grill lights.', '同時に3回呼ぶ → 3台で焼く|Call three times at once and three grills cook together.', '呼ばれるまで、寝てます。|It sleeps until called.'],
  more: ['1,000,000 回／月 無料|requests a month', '＋400,000 GB秒／月 · 最長30分|plus GB-seconds; up to 30 minutes per run', '有効期限 ずっと|VALID THRU: ALWAYS'],
  fun: ['ハイッ、ラムだ！|Yes! Lamb! (was asleep)', 'ラムだ！串|Lamb-da Skewer: one grill per call, cold when nobody calls'] },
'15e-lambda-counting-sheep': {
  what: 'Counting sheep, backwards: every count wakes one more lamb.',
  how: ['Count one (call your code once) and one lamb wakes.', '数えた分だけ、同時に起きる。|Every count wakes one, all at once.', '数えなければ ¥0|asleep costs nothing'],
  more: ['1,000,000 匹（回）／月 無料|requests a month', '＋400,000 GB秒／月 · 最長30分|plus GB-seconds; up to 30 minutes per run', '有効期限 ずっと|VALID THRU: ALWAYS'],
  fun: ['羊が一串、羊が二串、羊が三串…|One sheep skewer, two sheep skewers, three…', '数えました？|Did you count me?'] },
'04-anime-chocolate': {
  what: '誰にも頼まれてないけど、作った。|Nobody asked. I made it anyway. Chocolate for your own side project.',
  how: ['push ✓|Push your project.', 'build ✓|It gets built.', 'preview ✓|You get a preview.', '公開！見て見て！|look what I made'],
  more: ['Hobby edition'],
  warn: ['非商用・¥0|non-commercial'],
  fun: ['あと1個で完成！|One more button!', 'はい、次！|Next one!', '作りたかった夜の記録|nights I felt like making', '今夜で3日連続|3-day streak', '深夜のいちご味|midnight strawberry'] },
'01-chocolate': {
  what: 'A bitter bar for a personal project. Each square of chocolate is a day on your commit graph.',
  how: ['Make something.', 'Push your project.', 'It goes live.'],
  more: ['Hobby edition'],
  warn: ['非商用です|non-commercial', '週末限定|weekends only'],
  fun: ['Vercel風味 ビター|bitter', '毎日コミットする予定でした。|I meant to commit daily.', '内容量：28マス中6マス|6 of 28 squares', '¥0'] },
'30-turnstile-no-pick-chocolate': {
  what: 'A box of chocolate shaped like a picture puzzle, except there is nothing to pick.',
  how: ['信号機の画像をすべて選択|Select all the traffic lights: crossed out.', 'パズルなし。どうぞ、そのまま。|No puzzles. Just come in and have a chocolate.', '人間ですね。|You’re human. That was the whole test.', '怪しいときだけ、チェックひとつ。|A checkbox, only if unsure.'],
  more: ['無料・何回でも|Free, unlimited checks', '20個まで · どのサイトでも|20 widgets, any website'],
  fun: ['ワタシモ、人間デス。|I am also human.', 'あ、結構です。|Oh, no thanks.'] },
'20c-step-functions-candy-machine': {
  what: '順番どおり。失敗しても、手は打ってある。|Every step in order, with a plan for failure.',
  how: ['1. 粉|powder', '2. 水|water', '3. 練る|mix. 失敗したら、もう一回 ×3: Failed? Loop back and try again.', '4. 完成|done'],
  more: ['4,000 ステップ／月 無料|state transitions a month', '有効期限 ずっと|VALID THRU: ALWAYS'],
  warn: ['1年待っても、固まりません。|A step can wait up to a year.', 'やり直しも1回に数えます|Retries count too. Standard Workflows.'],
  fun: ['三回目です。|Attempt three.', 'だめなら、飴ちゃん。|Still failed? Have a sweet.', '失敗したら、もう一回。|Failed? Loop back and try again.'] },
'21c-sqs-leave-it-gummy': {
  what: '急ぎの用も、グミになれば待ってくれる。|Leave-It-There Gummy: work can wait its turn.',
  how: ['New work, such as 注文 (an order), 写真 (a photo) or メール (mail), sticks on the end of the line.', 'Your program takes one from the other end, at its own pace.', 'ただいま もぐもぐ中|chewing now', '飲み込むまで、消えません|not gone until swallowed: a job stays until it is finished.'],
  more: ['1,000,000 回／月 無料|requests a month', '有効期限 ずっと|VALID THRU: ALWAYS'],
  warn: ['だいたい順番どおり|mostly in order', '賞味期限 4日（最長14日）|best within 4 days, 14 at most'],
  fun: ['もぐもぐ…そこ、置いといて。|Mm, just leave it there.', '置いといてグミ|Leave-It-There Gummy'] },
'23-eventbridge-scheduler-calendar': {
  what: '扉が、約束を守ります。|The doors keep your appointments. A chocolate house where each door is a schedule.',
  how: ['Give each job a time.', 'The door opens by itself when the time comes.', '本人は、寝ています。|The owner is asleep.'],
  art: '<ul><li>毎朝9時<span class="e" lang="en">every day at 9:00</span></li><li>5分ごと（丁番が限界）<span class="e" lang="en">every 5 min (poor hinges)</span></li><li>大晦日 23:59、1回だけ<span class="e" lang="en">one time only</span></li><li>9時は、その街の9時<span class="e" lang="en">9:00 in Tokyo, 9:00 in New York</span></li><li>だいたい15分以内に<span class="e" lang="en">within 15 minutes, roughly</span></li><li>留守なら、また来ます<span class="e" lang="en">no answer? It tries again</span></li></ul>',
  more: ['14,000,000 回／月 無料|invocations a month', '毎月 新しい暦|A NEW CALENDAR MONTHLY'],
  warn: ['使わなかった分は、くりこせません|unused doors do not roll over'] },
'08d-runner-warmer': {
  what: 'テストを回した熱で、ぽかぽか。|Single-Use Runner Warmer: heated by running your tests.',
  how: ['push|10℃: you press it.', 'build|38℃: warming up.', 'test|52℃, toasty. テスト中…あと3分！ Running tests… 3 minutes left!', '処分|さよなら: runner removed.'],
  more: ['runs-on: ubuntu-slim'],
  warn: ['持続：最大15分。次の job は新しい一個。|Lasts up to 15 minutes. Every job gets a new one.'],
  fun: ['1個 = 1 job', '使い捨てランナーカイロ|Single-Use Runner Warmer'] },
'13d-gemini-five-ink-pen': {
  what: '文字も写真も声も動画も、まとめて聞けるAI。|A five-color pen: one AI that takes five kinds of input.',
  how: ['Give it 文字 (text), 写真 (a photo), 声 (voice), 動画 (video) or 書類 (a file).', '全部押しても、詰まらない。|Push them all. It won’t jam.', 'どれか一色でも、書けます。|One color at a time works too.'],
  art: '<p>これ、作れる？<span class="e" lang="en">With a note: みそ汁, いりこ 5匹 (miso soup, five dried sardines).</span></p><p>AIの答え<span class="e" lang="en">underlines show which input each part came from</span></p><p>作れます！ <u>豆腐とねぎ</u>に、<u>いりこ5匹</u>。<u>弱火で</u>、<u>混ぜすぎない</u>。<span class="e" lang="en">“You can! Tofu and green onion, five dried sardines, low heat, and don’t over-stir.”</span></p>',
  warn: ['無料分の入力は製品改善に使われます*|*not in EEA, UK, CH'],
  fun: ['無料枠あり・カード不要|Free tier, no card'] },
'29b-sentry-push-it-back': {
  what: 'エラーの痛いところに、ぴたっ。|It hurts right here, doesn’t it? Plasters that find the bug.',
  how: ['Your app breaks while someone is using it.', 'Sentry collects the stack trace and points to the line: 42行目, cart.js : line 42.', '見つけたら、メールします。|Emails you when it finds one.'],
  art: '<pre>38  function total(cart) {\n39    let sum = 0\n40    for (const item\n41        of cart.items) {\n42      sum += item    ← null? undefined\n43    }\n44    return sum\n45  }</pre><p>診断書<span class="e" lang="en">the stack trace</span></p><pre>app.js:7\ncheckout.js:18\ncart.js:42\nTypeError</pre>',
  more: ['月5,000エラー、無料。|5,000 errors a month, free', 'おひとり様用 カード不要|one user, no card'],
  warn: ['同じ痛みは、ひとつのカルテに。|Same error again? One chart, not fifty.'],
  fun: ['なんか、動かない…|It’s just… not working…', 'ぎゅっ'] },
'19b-cognito-face-pass': {
  what: '一回貼ったら、どの扉も顔パス。|A sheet mask. Put it on once. Every door knows you.',
  how: ['メール、SNS、会社。どれを貼っても同じ人。|Email, social or work: pick any, still you.', 'Walk through the アプリ (App) door, then the API door.', '二枚で二段階|two-factor: a second mask.'],
  more: ['10,000 人／月 無料|monthly active users', '有効期限 ずっと|VALID THRU: ALWAYS'],
  warn: ['1時間で乾く|The token dries out after 1 hour.', '美容液で復活|A refresh token brings it back, for 30 days.', 'token: 1 hour · refresh: 30 days', '会社ログインは50人まで · SMSは別料金|50 users via SAML/OIDC. Lite and Essentials. SMS is extra.'],
  fun: ['あ、どうも〜|Oh, hello.', 'どうぞ、どうぞ。|After you.'] },
'11b-r2-free-exit-lockers': {
  what: 'ファイルを預ける。出すときは、タダ。|Keep your files here. Taking them out is free.',
  how: ['ファイル預かり所|leave your files here: 写真, 音声, 控え, ログ, 配布物, 素材, 書類, 動画.', 'Take them out by the 出口 (exit): いくら出しても ¥0, however much you take.', 'よくある出口|The usual exit: 出すたび、お会計。 ¥¥¥ pay per exit.'],
  more: ['10GBまで ¥0|Standard storage a month', '＋書き込み100万回 · 読み出し1,000万回／月|about 1M writes and 10M reads a month', '転送料 いつも¥0|EGRESS: ALWAYS FREE'],
  warn: ['転送料はタダ。数えるのは回数だけ。|Only reads are counted.'] },
'17b-sns-party-popper': {
  what: '一人ずつ言うの、めんどくさい。|Fan-Out Popper: why tell everyone one at a time?',
  how: ['聞いて聞いてー！|Everyone, listen!', 'Pull the string once: publish one message.', 'Every subscriber gets it: Lambda runs code, SQS waits in line, HTTP/S, メール.'],
  more: ['1,000,000 回／月 無料|publishes', 'HTTP/S 10万件／月', 'メール 1,000通／月', '有効期限 ずっと|VALID THRU: ALWAYS'],
  warn: ['超えた分は、請求。|Past the free amount, you are billed.', 'SMSは別料金|SMS billed separately'] },
'17c-sns-party-popper': {
  what: '一人ずつ言うの、めんどくさい。|The party size: why tell everyone one at a time?',
  how: ['聞いて聞いてー！|Everyone, listen!', 'One pull sends the same news, できた！, to everyone subscribed.', 'Lambda 起きた！|awake!', 'SQS 並んどくね|I’ll queue', 'HTTP/S 届いたよ|got it', 'メール 読んだ〜|read it'],
  more: ['1,000,000 回／月 無料|publishes a month', 'HTTP/S 10万件 · メール 1,000通／月 · SMSは別料金|free deliveries a month; SMS costs extra', '有効期限 ずっと|VALID THRU: ALWAYS'],
  fun: ['Fan-Out Popper: why tell everyone one at a time?'] },
'31b-mongodb-junk-bag': {
  what: '項目がバラバラでも、探せるデータベース。|A junk-parts bag as a database: every record can have different fields.',
  how: ['1袋＝データ1件。|One pouch is one record.', '項目は、袋ごとに自由。|Each has whatever fields it needs.', '端が2つあるのは？|Which has 2 ends? parts.find({ ends: 2 })', '→ 1件、見つかりました。|1 record found', '項目は、あとから足してOK|add fields any time'],
  art: '<p>コレクション「parts」<span class="e" lang="en">one collection, 6 records</span></p><pre>_id: 1  name: "ファン", rpm: 1200\n_id: 2  label: "卒論", year: 1998, sad: true\n_id: 3  buttons: 4\n_id: 4  type: "真空管", glows: true\n_id: 5  length: "3m", ends: 2, color: "橙"\n_id: 6  ???: "動くかも"</pre>',
  more: ['データベース 512MB|half a GB', '512MB、ずっと無料。|512 MB, free forever. One free cluster per project.'],
  fun: ['満タン', 'カード不要|no card'] },
'32b-convex-everyones-remote': {
  what: '関数をひとつ呼べば、全員の画面が変わる。|Backend functions for your app. Call one, and everyone’s screen updates.',
  how: ['ボタン＝あなたの関数|each button is a function you wrote', 'ピッ！|click: you call one.', '更新、押してないのに。|Nobody hit refresh: every screen already shows GOAL!! 3 - 2.'],
  art: '<ul><li>addGoal()<span class="e">1点入れる</span></li><li>sendCheer()<span class="e">応援する</span></li><li>startGame()<span class="e">試合を始める</span></li><li>undoGoal()<span class="e">やっぱりなし</span></li></ul>',
  more: ['関数、月100万回無料。|1 million function calls a month, free', 'データベース 0.5GBつき|0.5 GB database included'],
  fun: ['おおーっ！|Ooooh!'] },
'27b-firebase-far-away-tap': {
  what: 'どこにいても、肩をトントン。|A tap on the shoulder, from anywhere.',
  how: ['Your server sends a message.', 'A very long magic hand reaches over sea and mountains: トン、トン.', 'スマホにも、ブラウザにも。|Android, iPhone and web.', '一人だけでも、みんなまとめても。|One person, or everyone following a topic.'],
  more: ['送信無料・カード不要|Free to send, no card', '¥0'],
  warn: ['寝てても、待ちます。最長4週間。|Device offline? It waits up to four weeks by default, then taps.'],
  fun: ['おにぎり、落としますよ。|You’re about to drop your rice ball.', 'え？|Oh?'] },
'33b-oracle-armed-pc': {
  what: 'Armのサーバーを、まるごと1台。|A PC with arms: a whole Arm server of your own, in the cloud.',
  how: ['Sign up and pass an ID check.', 'Log in: $ ssh あなた@雲', 'You get a 仮想マシン: a virtual machine, all yours.', '箱は空です。本体は雲の上。|The box is empty. The machine is in the cloud.'],
  art: '<table><tr><th>CPU<td>Arm 2コア<br><span lang="en">2 Arm cores</span> (コア1, コア2)<tr><th>メモリ<td>12GB <span lang="en">memory</span><br>1GB × 12枚！<tr><th>本体<td>仮想マシン<br><span lang="en">a virtual machine, all yours</span></table>',
  more: ['2コア+12GB 無料|Arm cores + memory', '有効期限 ずっと|VALID THRU: ALWAYS'],
  warn: ['カードは本人確認だけ。有料に変えるまで、請求なし。|ID check only. No charge unless you upgrade.', '7日さぼると、回収されるかも。|Idle for 7 days? It may be taken back.'],
  fun: ['サボるな！|No slacking!'] },
'25b-cloud-run-microwave-wall': {
  what: 'どんな容器でも、そのままどうぞ。|Shall I heat it up? Any container is fine.',
  how: ['Hand over your container: Java, Node, Go, Python, なんでも (anything).', '並んだ分だけ、動きます。|As many run as the queue needs.', 'The other microwaves sleep: z z z.', 'お客ゼロなら、0台。最初の人は少し待つ。|No one? All off. The first one waits a bit.'],
  more: ['2,000,000 回／月 無料|requests a month', '＋18万 vCPU秒 · 36万 GiB秒|180,000 vCPU-s and 360,000 GiB-s, request-based billing', '毎月リセット|RESETS MONTHLY'],
  fun: ['いらっしゃいませ！|Next, please!'] },
'34c-ec2-karaoke': {
  what: '好きな大きさの部屋を借りて、中は自由。|A karaoke house for code: rent a room in the size you need, and what you do inside is up to you.',
  how: ['Pick a size, from a room for one to a party room.', 'Every room is its own sealed box. You never hear the neighbours: that is a virtual machine.', 'All the boxes sit in one big building, a shared computer.', 'Each room has its own clock, and you pay until you leave.'],
  warn: ['「お時間です」の電話は、来ません。|No one calls to say time’s up. It runs until you stop it.', '中身は、ぜんぶ自分で管理。|What runs inside is yours to manage.'],
  fun: ['延長中：05:42:17|still running', '4人用の部屋：猫、一匹|room for four: one cat'] },
'35c-rds-pickle-bed': {
  what: '毎日の世話は、おまかせ。|A pickle bed needs looking after every day, and so does a database. Here someone else does it.',
  how: ['Everything has its own cell, in named columns and numbered rows.', 'You ask for what you want: one cucumber, please.', 'AWS makes the backups (控え), mends it (つぎ当て) and looks after the box.', 'You never touch the bed itself.'],
  more: ['6種類から選べる|MySQL, PostgreSQL, MariaDB, Oracle, SQL Server or Db2'],
  warn: ['止めても、7日で自動的に起きます。|Stop it, and it starts again after 7 days.', '予備はオプション。|The spare (standby) is optional.'],
  fun: ['さわらなくて、よろしい。|Hands off. I’ve got it.', 'きゅうり、ください。|One cucumber, please.'] },
'36-glacier-mammoth-meat': {
  what: '安く、深く、凍らせる。|A bargain freezer for old files you have to keep and almost never open.',
  how: ['Put the files in. They freeze.', 'Leave them there for months or years.', 'Need one? Ask for it, and wait for it to thaw.'],
  more: ['12時間以内に解凍|to thaw (standard)', '急がないなら、48時間以内。|No rush? Bulk takes up to 48 hours.'],
  warn: ['すぐ消しても、180日分は請求。|Billed for at least 180 days, even if deleted sooner.', '取り出しは別料金。|Taking files out costs extra.'],
  fun: ['まだ？|Ready yet?', '安いには、理由がある。|There’s a reason it’s cheap.'] },
'37-rekognition-probably-onigiri': {
  what: 'これ、なに？に答えるAPI。|Show it a photo and it lists what it sees, with a score for how sure it is.',
  how: ['Your app sends a photo.', 'It finds the things in it and names them.', 'Each name comes with a score: おにぎり 99%, おにぎり 98%, おにぎり 61%.', 'You decide how sure is sure enough.'],
  warn: ['数字は「自信」。正解とは限らない。|The score is confidence, not proof.', '写真と点数はイメージ|Photo and scores are made up.'],
  fun: ['にゃ？|Meow?'] },
};

/* One layout for every back. */
const bi = (s) => { const [a, b] = s.split('|'); return b ? `${a}<span class="e" lang="en">${b}</span>` : `<span${/[぀-ヿ一-鿿]/.test(a) ? '' : ' lang="en"'}>${a}</span>`; };
const list = (tag, a) => `<${tag}>${a.map((s) => `<li>${bi(s)}</li>`).join('')}</${tag}>`;
const part = (title, html) => html ? `<h3 lang="en">${title}</h3>${html}` : '';
const backTop = ({ what, how, art }) => `<p class="what">${bi(what)}</p>${part('How it works', list('ol', how))}${art || ''}<h3 lang="en">Contents</h3>`;
const backMore = ({ more }) => more ? list('ul', more) : '';
const backEnd = ({ warn, fun }) => `${part('Watch out', warn ? list('ul', warn) : '')}${part('For fun', fun ? list('ul', fun) : '')}`;

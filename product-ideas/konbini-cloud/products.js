/* Every pack on sale, in one place. The whole shop (store-b.html) and the gallery (index.html) draw themselves from this file.
   To add a pack: make boards/<b>.html, boards/front/<b>.html and both previews, add one line to PACKS, its service to SERVICES if it is new,
   and its back to backs.js. Then run: node check_products.cjs
   Boards in drafts/ and archive/ are not for sale and don't belong here. */

/* What kind of thing each service is: icon file: [jp, en, plain words jp, plain words en]. Generic icons of our own, no brand art. */
const KINDS = {
  site: ['サイト公開', 'Website hosting', 'サイトを置くと、みんなが見られる。', 'Puts your site online.'],
  serverless: ['サーバーレス', 'Serverless', '呼ばれた時だけ、コードが動く。', 'Your code runs only when called. No server to look after.'],
  server: ['サーバー', 'Server', 'コードを動かす、借りたコンピューター。', 'A rented computer that runs your code.'],
  backend: ['バックエンド', 'App backend', 'アプリの裏方。関数とデータを預かる。', 'The behind-the-scenes half of an app: functions and data.'],
  database: ['データベース', 'Database', '記録をしまって、すぐ探せる。', 'Keeps records and finds them again.'],
  files: ['ファイル置き場', 'File storage', '写真や動画を、丸ごと預かる。', 'Keeps whole files, like photos and videos.'],
  ai: ['AI API', 'AI API', 'アプリから、AIに聞ける。', 'Lets your app ask an AI.'],
  cdn: ['近くから配信', 'Fast delivery (CDN)', '見る人の近くに、写しを置く。', 'Keeps copies near visitors, so pages load fast.'],
  login: ['ログイン', 'Sign-in', '誰なのか、確かめる。', 'Checks who someone is.'],
  bots: ['ロボット対策', 'Bot check', '人かロボットか、見分ける。', 'Tells people and robots apart.'],
  notify: ['お知らせ', 'Notifications', '相手に、すぐ知らせる。', 'Tells people or programs that something happened.'],
  email: ['メール送信', 'Email', 'アプリから、メールを送る。', 'Sends email from your app.'],
  queue: ['順番待ち', 'Queue', '仕事を並ばせて、ひとつずつ。', 'Lines work up so nothing gets lost.'],
  steps: ['段取り', 'Workflow', '決めた順番で、進める。', 'Runs steps in the right order.'],
  clock: ['時間予約', 'Scheduler', '決めた時刻に、動かす。', 'Starts things at a set time.'],
  ci: ['テストと公開', 'Test and ship (CI/CD)', 'コードを確かめて、送り出す。', 'Checks your code, then sends it out.'],
  watch: ['見張り', 'Monitoring', 'おかしい時に、気づける。', 'Notices when something goes wrong.'],
};

/* Services. use: what it does [jp, en]. amount: the free amount [jp, en]. A service that is not free has price instead: [shelf tag, jp, en].
   card: 1 needed, 0 not needed, null = the pack doesn't say. print: small print.
   Free amounts are from the boards. Checked on the owners' own sites, 2026-12-30: Workers, Turnstile, Vercel, Supabase, Netlify, Neon, GitHub Actions.
   Prices were checked on Amazon's own pages, 2027-01-02.
   GitHub Actions: $12 of included use at $0.006 a minute on standard Linux is the 2,000 minutes on its pricing page. */
const AWS = 'After 6 months: Paid plan, card on file.', CF = 'Cloudflare’s plan pages don’t mention a card.';
const SERVICES = {
  vercel: { name: 'Vercel', kind: 'site', use: ['作ったものを、公開する。', 'Push your project and it goes live.'], amount: ['月100 GB', '100 GB of traffic and 1M function calls a month.'], card: null, cardNote: 'Vercel’s sign-up page doesn’t mention a card.', print: 'Hobby plan: personal, non-commercial use only. Go over and it can be paused.' },
  workers: { name: 'Cloudflare Workers', kind: 'serverless', use: ['世界の街で、コードをすぐ動かす。', 'Runs your code in cities around the world, right away.'], amount: ['1日10万回', '100,000 requests a day, 10 ms of CPU time each.'], card: null, cardNote: CF, print: 'The daily count resets at midnight UTC.' },
  supabase: { name: 'Supabase', kind: 'database', use: ['自分の行だけ見えるデータベース。', 'A database that shows people only their own rows.'], amount: ['500 MB', '500 MB database, 5 GB out and 50,000 monthly users.'], card: null, cardNote: 'Supabase’s pricing page doesn’t say if you need a card.', print: 'Two free projects. They pause after a week idle.' },
  netlify: { name: 'Netlify', kind: 'site', use: ['フォルダを落とすと、サイトになる。', 'Drop in a folder, get a live site.'], amount: ['月300クレジット', '300 credits a month. Each production deploy uses 15.'], card: null, cardNote: 'Netlify’s pricing page doesn’t say if you need a card.', print: 'Out of credits? All your sites pause until the next billing cycle.' },
  actions: { name: 'GitHub Actions', kind: 'ci', use: ['テストと公開を、自動で。', 'Tests and ships your code by itself.'], amount: ['月2,000分', '2,000 Linux minutes a month for private repos. Public repos are free.'], card: 0, cardNote: '', print: 'Without a card, it stops when the minutes run out. On ubuntu-slim, a job lasts up to 15 minutes.' },
  neon: { name: 'Neon', kind: 'database', use: ['使わない間は眠るデータベース。', 'A database that sleeps when idle and copies like a branch.'], amount: ['1 GB', 'Per project: 1 GB, plus 5 GB out and 100 compute hours (CU-hours) a month.'], card: 0, cardNote: '', print: 'Sleeps after 5 idle minutes. Wakes in under a second.' },
  r2: { name: 'Cloudflare R2', kind: 'files', use: ['ファイル置き場。出すのはタダ。', 'Keeps your files. Taking them out is free.'], amount: ['月10 GB', '10 GB, about 1M writes and 10M reads a month.'], card: 1, cardNote: 'Payment details needed to start.', print: 'Extra use is billed.' },
  gemini: { name: 'Gemini API', kind: 'ai', use: ['何でもまとめて聞けるAI。', 'One AI you can ask with text, photos, voice, video and files.'], amount: ['無料枠あり', 'Free tier. No amount printed on the pack.'], card: 0, cardNote: '', print: 'Free-tier input is used to improve products, except in the EEA, UK and Switzerland.' },
  groq: { name: 'Groq API', kind: 'ai', use: ['オープンなAIを、爆速で。', 'Runs open AI models for your app, very fast.'], amount: ['無料枠あり', 'Free tier. No amount printed on the pack.'], card: 0, cardNote: '', print: 'About 1,000 tokens a second with GPT-OSS 20B.' },
  lambda: { name: 'AWS Lambda', kind: 'serverless', use: ['呼ばれた時だけ動くコード。', 'Code that wakes when called and sleeps for free.'], amount: ['月100万回', '1M requests and 400,000 GB-seconds a month.'], card: 1, cardNote: AWS, print: 'Up to 30 minutes per run.' },
  dynamo: { name: 'Amazon DynamoDB', kind: 'database', use: ['鍵ひとつで出るデータベース。', 'A database: one key, one record, fast.'], amount: ['25 GB', '25 GB, plus 25 small writes and 25 reads a second.'], card: 1, cardNote: 'Free plan ends within 6 months. After that: Paid plan, card on file.', print: 'Provisioned mode, Standard, per Region.' },
  sns: { name: 'Amazon SNS', kind: 'notify', use: ['ひと声で、みんなに知らせる。', 'Say it once and everyone subscribed hears it.'], amount: ['月100万回', '1M publishes, 100,000 HTTP/S and 1,000 emails a month.'], card: 1, cardNote: AWS, print: 'SMS is billed separately.' },
  cloudfront: { name: 'Amazon CloudFront', kind: 'cdn', use: ['近くの街から、すぐ届ける。', 'Keeps copies of your site close to visitors.'], amount: ['月1 TB', '1 TB out and 10M requests a month.'], card: 1, cardNote: AWS, print: 'On the pay-as-you-go plan.' },
  cognito: { name: 'Amazon Cognito', kind: 'login', use: ['ログイン係。', 'Handles sign-in for your app.'], amount: ['月1万人', '10,000 monthly active users.'], card: 1, cardNote: AWS, print: '50 users via company login. SMS is extra.' },
  step: { name: 'AWS Step Functions', kind: 'steps', use: ['順番と、失敗した時の段取り。', 'Runs steps in order, with a plan for failure.'], amount: ['月4,000ステップ', '4,000 state transitions a month.'], card: 1, cardNote: AWS, print: 'Retries count too. Standard Workflows.' },
  sqs: { name: 'Amazon SQS', kind: 'queue', use: ['仕事の順番待ち。', 'A queue where work waits its turn.'], amount: ['月100万回', '1M requests a month.'], card: 1, cardNote: AWS, print: 'Messages keep 4 days, 14 at most.' },
  watch: { name: 'Amazon CloudWatch', kind: 'watch', use: ['アプリを見張って、鳴らす。', 'Watches your app and sounds the alarm.'], amount: ['月5 GB', '5 GB of logs a month, 10 custom metrics, 10 alarms.'], card: 1, cardNote: AWS, print: 'Standard alarms.' },
  sched: { name: 'Amazon EventBridge Scheduler', kind: 'clock', use: ['決めた時刻に、動かす。', 'Starts things on time, once or on repeat.'], amount: ['月1,400万回', '14M invocations a month.'], card: 1, cardNote: AWS, print: 'Unused ones do not roll over.' },
  xray: { name: 'AWS X-Ray', kind: 'watch', use: ['どこが遅いか、骨まで見える。', 'Shows which part of a request is slow.'], amount: ['月10万件', '100,000 traces recorded and 1M retrieved a month.'], card: 1, cardNote: AWS, print: 'Traces are kept 30 days.' },
  run: { name: 'Google Cloud Run', kind: 'serverless', use: ['どんなコンテナも、動かす。', 'Runs any container, as many as the queue needs.'], amount: ['月200万回', '2M requests, 180,000 vCPU-s and 360,000 GiB-s a month.'], card: 1, cardNote: 'Free tier needs a billing account.', print: 'At zero visitors it switches off, so the first one waits.' },
  render: { name: 'Render', kind: 'server', use: ['コードを注ぐと、サーバーになる。', 'Give it your code and it runs it as a live server.'], amount: ['月750時間', '750 free hours a month.'], card: 0, cardNote: '', print: 'Naps after 15 quiet minutes. Files don’t survive a nap.' },
  fcm: { name: 'Firebase Cloud Messaging', kind: 'notify', use: ['離れた肩を、トントン。', 'Sends notifications to phones and browsers.'], amount: ['送信無料', 'Free to send.'], card: 0, cardNote: '', print: 'Waits up to four weeks for an offline device.' },
  resend: { name: 'Resend', kind: 'email', use: ['アプリからメールを送る。', 'Sends email from your app.'], amount: ['月3,000通', '3,000 emails a month, up to 100 a day.'], card: 0, cardNote: '', print: 'The 101st today comes straight back.' },
  sentry: { name: 'Sentry', kind: 'watch', use: ['エラーの場所を、教える。', 'Finds the line where your app broke.'], amount: ['月5,000エラー', '5,000 errors a month.'], card: 0, cardNote: '', print: 'One user.' },
  turnstile: { name: 'Cloudflare Turnstile', kind: 'bots', use: ['パズルなしで、人か確かめる。', 'Checks that visitors are human, without the puzzles.'], amount: ['何回でも', 'Unlimited checks. Up to 20 widgets, 10 hostnames each.'], card: null, cardNote: CF, print: 'Shows a checkbox only if unsure.' },
  mongo: { name: 'MongoDB Atlas', kind: 'database', use: ['項目がバラバラでも探せる。', 'A database where every record can have different fields.'], amount: ['512 MB', '512 MB, free forever.'], card: 0, cardNote: '', print: 'One free cluster per project.' },
  convex: { name: 'Convex', kind: 'backend', use: ['ひとつ呼べば、全員に届く。', 'Backend functions. Call one, and everyone’s screen updates.'], amount: ['月100万回', '1M function calls a month and a 0.5 GB database.'], card: null, cardNote: '', print: 'Each button is a function you wrote.' },
  oracle: { name: 'Oracle Cloud', kind: 'server', use: ['雲の上の、自分のサーバー。', 'A whole Arm server of your own, in the cloud.'], amount: ['2コア+12 GB', '2 Arm cores and 12 GB of memory.'], card: 1, cardNote: 'ID check only. No charge unless you upgrade.', print: 'Idle for 7 days? It may be taken back.' },
  // not free: price is [shelf tag, jp, en]
  ec2: { name: 'Amazon EC2', kind: 'server', use: ['好きな大きさのサーバーを、借りる。', 'Rent a server in the size you need.'], price: ['1秒ごと', '1秒ごとに課金', 'Billed per second while it runs, one minute at least. Bigger sizes cost more.'], card: 1, cardNote: AWS, print: 'Billed even if it sits idle. Stop it and the usage charge stops, but its disk still costs.' },
  rds: { name: 'Amazon RDS', kind: 'database', use: ['SQLのデータベース。世話はAWS。', 'An SQL database that AWS looks after.'], price: ['時間＋保管', '動いている時間と、保管する量で課金', 'Billed for running time and for storage.'], card: 1, cardNote: AWS, print: 'Stop it, and it starts again by itself after 7 days. Storage is billed while it is stopped.' },
  glacier: { name: 'Amazon S3 Glacier Deep Archive', kind: 'files', use: ['めったに見ないファイルを、冷凍保存。', 'Deep-freezes files you almost never open.'], price: ['約$1／TB', '1TB、月約$1', 'About $1 a month for 1 TB, in US regions for example. Taking files out costs extra.'], card: 1, cardNote: AWS, print: 'Up to 12 hours to thaw. Billed for at least 180 days, even if deleted sooner.' },
  rekognition: { name: 'Amazon Rekognition', kind: 'ai', use: ['写真に何があるか、自信つきで答える。', 'Says what’s in a photo, and how sure it is.'], price: ['$0.001／枚', '1枚あたり $0.001', '$0.001 an image for the first 1M a month, from AWS’s pricing example.'], card: 1, cardNote: AWS, print: 'The score is confidence, not proof.' },
};

/* Shop sections, in order, with their colours. */
const SHELVES = [
  { id: 'cold', jp: '冷蔵', en: 'Cold case', s: '#14123a', t: '#fff', b: '#cfeaff', l: '#eef7ff', p: '#2b6ea3', g: '#14506f' },
  { id: 'meal', jp: 'お弁当・麺', en: 'Lunch and noodles', s: '#00a37a', t: '#fff', b: '#ffe2b8', l: '#fff6e4', p: '#b8642a', g: '#7a3a12' },
  { id: 'sweet', jp: 'お菓子', en: 'Sweets', s: '#ff5f9e', t: '#17272f', b: '#ffd9e6', l: '#fff3f7', p: '#a83467', g: '#8a2456' },
  { id: 'daily', jp: '日用品', en: 'Everyday things', s: '#ffd23c', t: '#17272f', b: '#d6f1e6', l: '#f3fcf8', p: '#2f8f7a', g: '#0c5a49' },
  { id: 'denki', jp: '電気', en: 'Electronics', s: '#e8202f', t: '#fff', b: '#ffe14d', l: '#fff6bf', p: '#3a3f4b', g: '#7a4a00' },
];

/* Packs. b: board file name. s: service. shelf: section. k: shape ('hang' goes on the hooks, the rest stand on the shelf). h: shelf height.
   c: colour. w, hh: board size. Order here is the order on the shelf. */
const PACKS = [
  // Cold case
  { b: '05-anime-drink', s: 'workers', shelf: 'cold', k: 'can', h: 330, c: '#ff8a2a', jp: '0ms ドリンク', en: 'Cold-Start Energy Drink', w: 520, hh: 920 },
  { b: '02-energy-drink', s: 'workers', shelf: 'cold', k: 'can', h: 300, c: '#ff6a13', jp: '0ms ドリンク 旧缶', en: 'Cold-Start, classic can', w: 520, hh: 920 },
  { b: '09b-soda-ice', s: 'neon', shelf: 'cold', k: 'bag', h: 330, c: '#0c4a75', jp: 'ぐっすりソーダアイス', en: 'Scale-to-Zero Soda Ice', w: 440, hh: 920 },
  { b: '28-resend-letter-senbei', s: 'resend', shelf: 'cold', k: 'bag', h: 300, c: '#8d6fd1', jp: 'とどくせんべい', en: 'Letter Cracker', w: 680, hh: 1060 },
  { b: '14d-groq-one-second-wall', s: 'groq', shelf: 'cold', k: 'bag', h: 330, c: '#ffdf2b', jp: '早押しゼリー', en: 'Buzz-In Jelly', w: 680, hh: 1176 },
  { b: '22b-cloudwatch-watched-milk', s: 'watch', shelf: 'cold', k: 'hang', h: 350, c: '#2f63d8', jp: '見てるよミルク', en: 'Watched Milk', w: 680, hh: 1056 },
  { b: '16d-dynamodb-tin-wall', s: 'dynamo', shelf: 'cold', k: 'hang', h: 350, c: '#ffc93c', jp: 'ダイナモ缶', en: 'Dynamo Tin', w: 680, hh: 1106 },
  { b: '24b-xray-see-through-saba', s: 'xray', shelf: 'cold', k: 'hang', h: 350, c: '#f39a1f', jp: '丸見え鯖', en: 'See-Through Saba', w: 680, hh: 1056 },
  { b: '18b-cloudfront-corn-soup', s: 'cloudfront', shelf: 'cold', k: 'hang', h: 350, c: '#7fd6c2', jp: '最寄りコーンスープ', en: 'Nearest Corn Soup', w: 680, hh: 1056 },
  { b: '36-glacier-mammoth-meat', s: 'glacier', shelf: 'cold', k: 'hang', h: 350, c: '#e8182c', jp: '激安！マンモスの肉', en: 'Dirt-Cheap Mammoth', w: 680, hh: 1056 },
  // Lunch and noodles
  { b: '06-anime-bento', s: 'supabase', shelf: 'meal', k: 'box', h: 235, c: '#3ecf8e', jp: '行レベル弁当', en: 'Row-level Bento', w: 880, hh: 640 },
  { b: '03-bento', s: 'supabase', shelf: 'meal', k: 'box', h: 215, c: '#0d3b2a', jp: '行レベル弁当 並', en: 'Row-level Bento, regular', w: 880, hh: 640 },
  { b: '08b-build-ramen', s: 'actions', shelf: 'meal', k: 'bag', h: 235, c: '#c8161d', jp: '三分ビルド麺', en: '3-Minute Build Ramen', w: 880, hh: 640 },
  { b: '07b-drop-onigiri', s: 'netlify', shelf: 'meal', k: 'bag', h: 270, c: '#2ec4b6', jp: 'ドロップおにぎり', en: 'Netlify Drop Onigiri', w: 640, hh: 800 },
  { b: '26b-render-giant-cup', s: 'render', shelf: 'meal', k: 'box', h: 320, c: '#6a4fd0', jp: 'お湯だけサーバー', en: 'Just-Add-Water Server', w: 680, hh: 1080 },
  { b: '23b-eventbridge-scheduler-ekiben', s: 'sched', shelf: 'meal', k: 'hang', h: 350, c: '#f58f78', jp: '定刻弁当', en: 'On-Time Ekiben', w: 680, hh: 1056 },
  { b: '15b-lambda-skewer', s: 'lambda', shelf: 'meal', k: 'hang', h: 350, c: '#5b2f1d', jp: 'ラムだ！串', en: 'Lamb-da Skewer', w: 640, hh: 880 },
  { b: '15e-lambda-counting-sheep', s: 'lambda', shelf: 'meal', k: 'hang', h: 350, c: '#4a38b8', jp: '羊が一串', en: 'Counting Lamb-da', w: 680, hh: 1056 },
  { b: '35c-rds-pickle-bed', s: 'rds', shelf: 'meal', k: 'hang', h: 350, c: '#c9743a', jp: 'おまかせぬか床', en: 'Looked-After Pickles', w: 680, hh: 1056 },
  // Sweets
  { b: '04-anime-chocolate', s: 'vercel', shelf: 'sweet', k: 'box', h: 310, c: '#8a2456', jp: '個人開発チョコ', en: 'Personal Project Chocolate', w: 640, hh: 880 },
  { b: '01-chocolate', s: 'vercel', shelf: 'sweet', k: 'box', h: 290, c: '#3a1d12', jp: '個人開発チョコ ビター', en: 'Personal Project, bitter', w: 640, hh: 880 },
  { b: '30-turnstile-no-pick-chocolate', s: 'turnstile', shelf: 'sweet', k: 'box', h: 330, c: '#33180c', jp: '選ばないチョコ', en: 'No-Pick Chocolate', w: 680, hh: 1060 },
  { b: '20c-step-functions-candy-machine', s: 'step', shelf: 'sweet', k: 'hang', h: 350, c: '#8fce3f', jp: 'だんどり練り菓子', en: 'Step-by-Step Candy', w: 680, hh: 1056 },
  { b: '21c-sqs-leave-it-gummy', s: 'sqs', shelf: 'sweet', k: 'hang', h: 350, c: '#ffd23c', jp: '置いといてグミ', en: 'Leave-It-There Gummy', w: 680, hh: 1092 },
  { b: '23-eventbridge-scheduler-calendar', s: 'sched', shelf: 'sweet', k: 'hang', h: 350, c: '#0f5a45', jp: '時間ですチョコ', en: 'It’s-Time Chocolate', w: 680, hh: 1056 },
  { b: '37-rekognition-probably-onigiri', s: 'rekognition', shelf: 'sweet', k: 'hang', h: 350, c: '#ff7fb8', jp: 'たぶん、おにぎり。', en: 'Probably a Rice Ball', w: 680, hh: 1056 },
  // Everyday things
  { b: '08d-runner-warmer', s: 'actions', shelf: 'daily', k: 'bag', h: 310, c: '#f04e1a', jp: '使い捨てランナーカイロ', en: 'Single-Use Runner Warmer', w: 640, hh: 880 },
  { b: '13d-gemini-five-ink-pen', s: 'gemini', shelf: 'daily', k: 'box', h: 330, c: '#23235c', jp: '全部押しペン', en: 'Push-All Pen', w: 680, hh: 1080 },
  { b: '29b-sentry-push-it-back', s: 'sentry', shelf: 'daily', k: 'box', h: 320, c: '#3a2a63', jp: 'ここでしょ？', en: 'Found-It Plaster', w: 680, hh: 1060 },
  { b: '19b-cognito-face-pass', s: 'cognito', shelf: 'daily', k: 'hang', h: 350, c: '#1fa3ad', jp: '顔パスパック', en: 'Face-Pass Mask', w: 680, hh: 1056 },
  { b: '11b-r2-free-exit-lockers', s: 'r2', shelf: 'daily', k: 'hang', h: 350, c: '#ff7a1c', jp: '出口無料ロッカー', en: 'Free-Exit Lockers', w: 680, hh: 1056 },
  { b: '17b-sns-party-popper', s: 'sns', shelf: 'daily', k: 'hang', h: 350, c: '#6d1f57', jp: '一斉クラッカー', en: 'Fan-Out Popper', w: 520, hh: 920 },
  { b: '17c-sns-party-popper', s: 'sns', shelf: 'daily', k: 'hang', h: 330, c: '#35b9d6', jp: '一斉クラッカー 大', en: 'Fan-Out Popper, party size', w: 920, hh: 860 },
  // Electronics
  { b: '31b-mongodb-junk-bag', s: 'mongo', shelf: 'denki', k: 'bag', h: 340, c: '#12a08a', jp: 'ジャンク袋', en: 'Junk-Parts Bag', w: 680, hh: 1060 },
  { b: '32b-convex-everyones-remote', s: 'convex', shelf: 'denki', k: 'box', h: 340, c: '#c8202b', jp: 'みんなのリモコン', en: 'Everyone’s Remote', w: 680, hh: 1060 },
  { b: '27b-firebase-far-away-tap', s: 'fcm', shelf: 'denki', k: 'box', h: 320, c: '#e8562a', jp: 'とんとん通知', en: 'Far-Away Tap', w: 680, hh: 1060 },
  { b: '33b-oracle-armed-pc', s: 'oracle', shelf: 'denki', k: 'hang', h: 350, c: '#ffcf24', jp: '腕つきパソコン', en: 'PC with Arms', w: 680, hh: 1056 },
  { b: '25b-cloud-run-microwave-wall', s: 'run', shelf: 'denki', k: 'hang', h: 350, c: '#3b57d6', jp: '温めますか？', en: 'Shall I Heat It Up?', w: 680, hh: 1056 },
  { b: '34c-ec2-karaoke', s: 'ec2', shelf: 'denki', k: 'hang', h: 350, c: '#8f4fd0', jp: 'ひとりカラオケ', en: 'Karaoke for One', w: 680, hh: 1056 },
];

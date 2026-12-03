<?php

namespace Database\Seeders;

use App\Models\{Training, Lesson, LessonBlock, Quiz, QuizQuestion, Feature, Tip};
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** محتوای آموزشی seed — از منبع واحد کلاینت (app-src/data/content.js) تولید شده؛ ویرایش نهایی از CMS (۶٫۱۲) */
class ContentSeeder extends Seeder
{
    public function run(): void
    {
        // ── features و قواعد باز شدن (۵٫۷) ──
        $features = [
    [
        'key' => 'tool.cashflow',
        'module_code' => 'CORE',
        'policy' => 'core',
        'is_active' => true
    ],
    [
        'key' => 'tool.assets',
        'module_code' => 'CORE',
        'policy' => 'core',
        'is_active' => true
    ],
    [
        'key' => 'tool.debts',
        'module_code' => 'CORE',
        'policy' => 'core',
        'is_active' => true
    ],
    [
        'key' => 'tool.shock',
        'module_code' => 'CORE',
        'policy' => 'core',
        'is_active' => true
    ],
    [
        'key' => 'tool.goals',
        'module_code' => 'CORE',
        'policy' => 'core',
        'is_active' => true
    ],
    [
        'key' => 'tool.pyramid',
        'module_code' => 'CORE',
        'policy' => 'core',
        'is_active' => true
    ],
    [
        'key' => 'tool.pledge',
        'module_code' => 'M1',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm1-welcome',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm1-welcome'
            ]
        ]
    ],
    [
        'key' => 'tool.fpm',
        'module_code' => 'M1',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm1-fpm',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm1-fpm'
            ]
        ]
    ],
    [
        'key' => 'tool.wealth-matrix',
        'module_code' => 'M1',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm1-fpm',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm1-fpm'
            ]
        ]
    ],
    [
        'key' => 'tool.compound',
        'module_code' => 'M1',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm1-chart',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm1-chart'
            ]
        ]
    ],
    [
        'key' => 'tool.freedom-sim',
        'module_code' => 'M1',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm1-chart',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm1-chart'
            ]
        ]
    ],
    [
        'key' => 'tool.beliefs',
        'module_code' => 'M2',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm2-brain',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm2-brain'
            ]
        ]
    ],
    [
        'key' => 'tool.budget',
        'module_code' => 'M3',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm3-budget',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm3-budget'
            ]
        ]
    ],
    [
        'key' => 'tool.hour-value',
        'module_code' => 'M3',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm3-budget',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm3-budget'
            ]
        ]
    ],
    [
        'key' => 'tool.leak-audit',
        'module_code' => 'M3',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm3-leaks',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm3-leaks'
            ]
        ]
    ],
    [
        'key' => 'tool.impulse-hold',
        'module_code' => 'M3',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm3-leaks',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm3-leaks'
            ]
        ]
    ],
    [
        'key' => 'tool.joy-list',
        'module_code' => 'M3',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm3-leaks',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm3-leaks'
            ]
        ]
    ],
    [
        'key' => 'tool.income-plan',
        'module_code' => 'M4',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm4-intro',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm4-intro'
            ]
        ]
    ],
    [
        'key' => 'tool.jitzon',
        'module_code' => 'M4',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm4-intro',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm4-intro'
            ]
        ]
    ],
    [
        'key' => 'tool.readiness',
        'module_code' => 'M4',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm4-intro',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm4-intro'
            ]
        ]
    ],
    [
        'key' => 'tool.portfolio',
        'module_code' => 'M5',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm5-intro',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm5-intro'
            ]
        ]
    ],
    [
        'key' => 'tool.invest-checklist',
        'module_code' => 'M5',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm5-intro',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm5-intro'
            ]
        ]
    ],
    [
        'key' => 'tool.profit-rules',
        'module_code' => 'M5',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm5-intro',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm5-intro'
            ]
        ]
    ],
    [
        'key' => 'tool.markets',
        'module_code' => 'M5',
        'policy' => 'soft_lock',
        'is_active' => true,
        'intro_lesson' => 'm5-intro',
        'unlock_rules' => [
            [
                'logic' => 'all',
                'rule_type' => 'lesson_completed',
                'ref_id' => 'm5-intro'
            ]
        ]
    ],
    [
        'key' => 'tool.advanced-reports',
        'module_code' => 'PRO',
        'policy' => 'paid',
        'is_active' => true,
        'unlock_rules' => [
            [
                'logic' => 'any',
                'rule_type' => 'level_reached',
                'ref_id' => 3
            ]
        ]
    ]
];
        foreach ($features as $f) {
            $feature = Feature::firstOrCreate(['key' => $f['key']], [
                'module_code' => $f['module_code'], 'policy' => $f['policy'], 'is_active' => $f['is_active'] ?? true,
                'intro_lesson' => $f['intro_lesson'] ?? null,
            ]);
            foreach ($f['unlock_rules'] ?? [] as $r) {
                $feature->unlockRules()->firstOrCreate([
                    'rule_type' => $r['rule_type'], 'ref_id' => is_string($r['ref_id']) ? $r['ref_id'] : (string) $r['ref_id'],
                ], ['logic' => $r['logic'] ?? 'all', 'params' => $r['params'] ?? null]);
            }
        }

        // ── نکته‌ی «؟» ابزارها (D5) ──
        foreach ([
    [
        'feature_key' => 'tool.shock',
        'lesson_slug' => 'm1-neuro',
        'text' => 'ضربه‌گیر یعنی چند ماهِ هزینه‌ی ضروری، نقد و در دسترس. حداقل الزامی ۳ ماه است؛ نردبان از ۷ روز شروع می‌شود.'
    ],
    [
        'feature_key' => 'tool.compound',
        'lesson_slug' => 'm1-chart',
        'text' => 'سود مرکب یعنی سودِ سود. زمان مهم‌ترین ورودی آن است — شروع کوچکِ زود، از شروع بزرگِ دیر جلو می‌زند.'
    ],
    [
        'feature_key' => 'tool.freedom-sim',
        'lesson_slug' => 'm1-chart',
        'text' => '۱۰٪ کاهش هزینه، هم هدف را کوچک‌تر می‌کند هم قسط ماهانه را؛ دو اثر، یک تصمیم.'
    ],
    [
        'feature_key' => 'tool.beliefs',
        'lesson_slug' => 'm2-brain',
        'text' => 'باورها تصمیم‌های مالی را از پشت صحنه هدایت می‌کنند؛ نوشتنشان اولین قدم بیرون آمدن است.'
    ],
    [
        'feature_key' => 'tool.budget',
        'lesson_slug' => 'm3-budget',
        'text' => '۵۰/۳۰/۲۰ نقطه‌ی شروع است نه قانون؛ درصدها را با واقعیت زندگی‌ات تنظیم کن.'
    ],
    [
        'feature_key' => 'tool.hour-value',
        'lesson_slug' => 'm3-budget',
        'text' => 'هر خرید را به ساعت زندگی ترجمه کن؛ «۸ ساعت از عمر من» از «۸۰۰ هزار تومان» صادق‌تر است.'
    ],
    [
        'feature_key' => 'tool.leak-audit',
        'lesson_slug' => 'm3-leaks',
        'text' => 'نشتی، پولی است که بی‌لذت خارج می‌شود. هر یافته: لغو، کاهش یا نگه‌داشتن — با عدد صرفه‌جویی.'
    ],
    [
        'feature_key' => 'tool.impulse-hold',
        'lesson_slug' => 'm3-leaks',
        'text' => '۲۴ ساعت فاصله، اکثر خواسته‌های تکانشی را محو می‌کند؛ فهرست صبر تصمیم را از هیجان جدا می‌کند.'
    ],
    [
        'feature_key' => 'tool.joy-list',
        'lesson_slug' => 'm3-leaks',
        'text' => 'خوشحالی‌های ارزان، جایگزین‌های واقعی خرج‌های هیجانی‌اند؛ فهرستت را از قبل پر کن.'
    ],
    [
        'feature_key' => 'tool.income-plan',
        'lesson_slug' => 'm4-intro',
        'text' => 'چهار مسیر درآمدی داری؛ برنامه یعنی مسیر فعلی + مسیر هدف + قدم‌های کوچکِ زمان‌دار.'
    ],
    [
        'feature_key' => 'tool.jitzon',
        'lesson_slug' => 'm4-intro',
        'text' => 'جتیزون فشار مسیر جدید را عدد می‌دهد؛ N بزرگ‌تر از ۱ یعنی تاب‌آوری بیشتری لازم داری.'
    ],
    [
        'feature_key' => 'tool.readiness',
        'lesson_slug' => 'm4-intro',
        'text' => 'برای هر پیش‌نیاز کسب‌وکار: دارم؟ ضروری؟ از کسی می‌شود گرفت؟ خودم می‌سازم؟'
    ],
    [
        'feature_key' => 'tool.portfolio',
        'lesson_slug' => 'm5-intro',
        'text' => 'سبد هدف، درصد و بازه‌ی مجاز هر کلاس دارایی است؛ اپ انحراف واقعی را باهاش مقایسه می‌کند.'
    ],
    [
        'feature_key' => 'tool.invest-checklist',
        'lesson_slug' => 'm5-intro',
        'text' => 'ضربه‌گیر کامل؟ بدهی پرهزینه؟ هدف روشن؟ — جواب‌ها از داده‌های خودت می‌آیند.'
    ],
    [
        'feature_key' => 'tool.profit-rules',
        'lesson_slug' => 'm5-intro',
        'text' => 'قاعده‌ی سیو سود را قبل از اوج هیجان بنویس؛ تصمیم از پیش نوشته‌شده، در لحظه اجرا می‌شود.'
    ],
    [
        'feature_key' => 'tool.markets',
        'lesson_slug' => 'm5-intro',
        'text' => 'معرفی بازارها فقط آموزشی است؛ تفاوت سرمایه‌گذاری و دلالی در «برنامه» است، نه در بازار.'
    ],
    [
        'feature_key' => 'tool.pledge',
        'lesson_slug' => 'm1-welcome',
        'text' => 'پیمان رشد مالی، تعهد کوتاه تو با خودت است: بدون شرم، بدون سرزنش، قدم‌به‌قدم.'
    ],
    [
        'feature_key' => 'tool.fpm',
        'lesson_slug' => 'm1-fpm',
        'text' => 'درآمد، هزینه و دارایی سه‌ضلعی ثروت‌اند؛ این نمای کلی از داده‌های واقعی تو ساخته می‌شود.'
    ],
    [
        'feature_key' => 'tool.wealth-matrix',
        'lesson_slug' => 'm1-fpm',
        'text' => 'ماتریس ثروت: جریان نقدی × دارایی؛ هر خانه استراتژی خودش را دارد.'
    ]
] as $tip) {
            Tip::firstOrCreate(['feature_key' => $tip['feature_key']], ['text' => $tip['text'], 'lesson_slug' => $tip['lesson_slug'] ?? null]);
        }

        // ── آموزش‌ها: ماژول‌های اصلی + کتابخانه‌ی مستقل ──
        $trainings = [
    [
        'slug' => 'm1',
        'kind' => 'core_module',
        'module_code' => 'M1',
        'order' => 1,
        'status' => 'published',
        'content_version' => 1,
        'reviewed_at' => '2026-11-18',
        'level_hint' => null,
        'lessons' => [
            [
                'slug' => 'm1-welcome',
                'duration_min' => 6,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'به «همراه مالی» خوش آمدی. این اپ جایگاه مالی‌ات را با چند داده‌ی ساده روشن می‌کند و همیشه فقط «یک کار مهم بعدی» را به تو نشان می‌دهد — نه یک فهرست بلند از وظایف. در این درس می‌بینیم چطور با کمترین لمس، بیشترین ارزش را از اپ بگیری و چرا با امضای «پیمان رشد مالی» شروع می‌کنیم.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'سه قاعده‌ی طلایی استفاده: ۱) هر عددی که می‌بینی یک «چرا» دارد — روی آن بزن تا دلیلش را ببینی. ۲) داده‌هایت را دوره‌ای تازه نگه‌دار؛ همان‌طور که سکه‌ها را نمی‌شماریم و گم می‌کنیم، داده‌ی کهنه هم جایگاه واقعی را نشان نمی‌دهد. ۳) قدم‌های کوچک را جشن بگیر؛ این اپ برای قهرمان‌های یک‌شبه ساخته نشده، برای آدم‌های واقعی ساخته شده.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'پیمان رشد مالی یک تعهد کوتاه با خودت است: بدون شرم، بدون سرزنش، با صداقت و قدم‌به‌قدم. پیمان را امضا می‌کنی، هر وقت خواستی نسخه‌ی جدیدی از آن را امضا می‌کنی. این امضا فقط برای خودت است و کاملاً خصوصی.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.pledge',
                        'body' => 'پیمان رشد مالی را بخوان و امضا کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m1-welcome'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m1-welcome',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'هر عددی که در اپ می‌بینی چه چیزی همراهش است؟',
                            'options' => [
                                "یک تبلیغ",
                                "دلیل و «چرا»",
                                "یک هشدار سرزنش"
                            ],
                            'correct' => 1,
                            'explanation' => 'اصل D4: هر عدد دلیل دارد.'
                        ],
                        [
                            'prompt' => 'رویکرد پیمان رشد مالی به اشتباه‌های مالی چیست؟',
                            'options' => [
                                "شرم و پشیمانی",
                                "سرزنش و مقصر دانستن",
                                "بدون شرم، بدون سرزنش، قدم‌به‌قدم"
                            ],
                            'correct' => 2,
                            'explanation' => 'لحن اپ طبق پیمان رشد مالی، حامی و غیرقضاوتی است.'
                        ],
                        [
                            'prompt' => 'بهترین روش جلوگیری از گم شدن داده‌های مالی چیست؟',
                            'options' => [
                                "ثبت یک‌باره و رها کردن",
                                "تازه نگه‌داشتن دوره‌ای داده‌ها",
                                "کتاب‌خانه‌ی کاغذی"
                            ],
                            'correct' => 1,
                            'explanation' => 'بررسی دوره‌ای داده را تازه نگه می‌دارد و جایگاه را دقیق نشان می‌دهد.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm1-chart',
                'duration_min' => 8,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => '«چارت رستگاری مالی» نقشه‌ی راه این اپ است. مثل یک چک‌لیست هوشمند از بالا به پایین بررسی می‌شود و اولین گره‌ای که هنوز کامل نشده، «قدم بعدی» تو می‌شود. گره‌ها به‌ترتیب: داده‌ی تازه ← درآمد/هزینه/دارایی ← ضربه‌گیر ← نشتی‌گیری ← تازگی ارزش دارایی‌ها ← هدف ← درآمد کافی.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'چرا این ترتیب؟ چون هر گره پایه‌ی گره‌ی بعدی است. تا وقتی جریان ماهانه‌ات مثبت نشده و ضربه‌گیر نداری، سراغ سرمایه‌گذاری رفتن مثل ساختن پله‌ی سوم بدون پله‌ی اول است. سود مرکب — جادوی زمان — فقط وقتی به کار می‌آید که پولِ آن در مسیر بماند؛ برای همین اول ضربه‌گیر و بعد رشد.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'عدد آزادی مالی هم همین‌جا معنا پیدا می‌کند: ۲۵ برابر هزینه‌ی سالانه‌ات (برحسب دلار) با بازده‌ی فرضی ۵٪، یعنی هزینه‌های زندگی از سود دارایی تأمین می‌شود — بدون آنکه اصل پول لمس شود. ماشین‌حساب سود مرکب نشان می‌دهد چه‌قدر با واریز ماهانه و زمان، این عدد ساخته می‌شود.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.compound',
                        'body' => 'با ماشین‌حساب سود مرکب، سبد فرضی خودت را بساز.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.freedom-sim',
                        'body' => 'با شبیه‌ساز عدد آزادی، اثر ۱۰٪ تغییر هزینه را ببین.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m1-chart'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m1-chart',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'اولین گره‌ی چارت رستگاری که کامل نشده چه می‌شود؟',
                            'options' => [
                                "نادیده گرفته می‌شود",
                                "قدم بعدی تو می‌شود",
                                "هشدار خطا می‌دهد"
                            ],
                            'correct' => 1,
                            'explanation' => 'موتور «قدم بعدی» اولین گره‌ی ناقص را کارت اصلی می‌کند.'
                        ],
                        [
                            'prompt' => 'چرا ضربه‌گیر قبل از سرمایه‌گذاری می‌آید؟',
                            'options' => [
                                "چون بانک‌ها این‌طور می‌گویند",
                                "چون پایه‌ی ثبات است و سرمایه‌گذاری بدون آن شکننده است",
                                "چون سود کمتری دارد"
                            ],
                            'correct' => 1,
                            'explanation' => 'هر گره پایه‌ی گره‌ی بعدی است؛ ضربه‌گیر ریسکِ مجبور به فروش در بدترین زمان را از بین می‌برد.'
                        ],
                        [
                            'prompt' => 'عدد آزادی مالی چه چیزی است؟',
                            'options' => [
                                "۲۵ برابر هزینه‌ی سالانه",
                                "مجموع همه‌ی بدهی‌ها",
                                "درآمد ماهانه × ۱۲"
                            ],
                            'correct' => 0,
                            'explanation' => 'هدف دلاری = هزینه‌ی سالانه × ۲۵ (ضریب پارامتری)؛ با بازده‌ی ۵٪ پوشش ۱۲۵٪ هزینه را می‌دهد.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm1-fpm',
                'duration_min' => 7,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => '«مدل عملکرد مالی» می‌گوید ثروت از بازی سه‌چیز می‌آید: جریان‌های درآمدی (پولی که وارد می‌شود)، هزینه‌ها (پولی که خارج می‌شود) و دارایی‌ها (پولی که می‌ماند و کار می‌کند). اگر فقط یکی را نگاه کنی، مثل دماسنجی که فقط گرما را می‌سنجد، تصویر ناقص می‌ماند.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'هرم جایگاه مالی همین مدل را به ۷ پله ترجمه می‌کند: از بی‌درآمدی و بدهکاری تا آزادی و رسالت مالی. پله‌ی تو از روی داده‌های خودت محاسبه می‌شود و هر پله شرط ورود روشنی دارد — پله حدس زده نمی‌شود، محاسبه می‌شود و همیشه با دلیل نمایش داده می‌شود.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'ماتریس ثروت دو محور این مدل را کنار هم می‌گذارد: جریان نقدی (مثبت/منفی) و میزان دارایی (کم/زیاد). هر خانه‌ی این ماتریس یک استراتژی متفاوت دارد؛ مثلاً جریان منفی + دارایی کم یعنی اولِ اول باید جریان را اصلاح کرد، و جریان مثبت + دارایی کم یعنی وقت ساختن دارایی است.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.fpm',
                        'body' => 'مدل عملکرد مالی خودت را از داده‌های واقعی‌ات ببین.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.wealth-matrix',
                        'body' => 'در ماتریس ثروت، جای فعلی‌ات را پیدا کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m1-fpm'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m1-fpm',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'سه جزء مدل عملکرد مالی کدام‌اند؟',
                            'options' => [
                                "درآمد، هزینه، دارایی",
                                "وام، بیمه، پس‌انداز",
                                "طلا، دلار، سکه"
                            ],
                            'correct' => 0,
                            'explanation' => 'جریان‌های درآمدی، هزینه‌ها و دارایی‌ها.'
                        ],
                        [
                            'prompt' => 'پله‌ی هرم چطور تعیین می‌شود؟',
                            'options' => [
                                "با حدس از سبک زندگی",
                                "از روی داده‌های خود کاربر محاسبه می‌شود",
                                "با نظر ادمین"
                            ],
                            'correct' => 1,
                            'explanation' => 'ارزیابی از پایین به بالا با ورودی‌های واقعی؛ حالت نامشخص هم صادقانه نشان داده می‌شود.'
                        ],
                        [
                            'prompt' => 'در خانه‌ی «جریان منفی + دارایی کم» ماتریس ثروت، اولویت چیست؟',
                            'options' => [
                                "خرید طلا",
                                "اصلاح جریان نقدی",
                                "وام گرفتن برای سرمایه‌گذاری"
                            ],
                            'correct' => 1,
                            'explanation' => 'اول جریان باید مثبت شود؛ دارایی‌سازی روی جریان منفی مثل ساختن بام بدون دیوار است.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm1-neuro',
                'duration_min' => 7,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'مغز ما برای دنیای امروزی طراحی نشده: سیستم قدیمی‌اش («مغز هیجانی») پاداش فوری را بزرگ می‌بیند و خطر دور را نادیده می‌گیرد. نوروفایننس می‌گوید اکثر خرج‌های تکانشی شکست اخلاقی نیستند، نتیجه‌ی این سیم‌کشی‌اند. راه‌حل، جنگیدن با خود نیست؛ طراحی محیط است.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'ضربه‌گیر (پس‌انداز اضطراری) دقیقاً همین کار را می‌کند: فاصله‌ی فیزیکی بین تو و بحران می‌سازد تا مغز هیجانی در لحظه‌ی اضطرار مجبور به تصمیم‌های ویرانگر (فروش با ضرر، وام فوری) نشود. برای همین حداقل ۳ ماه هزینه‌ی ضروری، «حداقلِ الزامی» است و ۶ ماه حالت توصیه‌شده است.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'نردبان ۷ روز ← ۳۰ روز ← ۹۰ روز ← ۱۸۰ روز همین مسیر را قدم‌های قابل‌رسیدن می‌کند. از کوچک‌ترین پله شروع کن؛ اولین برد ذهنی مهم‌تر از عدد بزرگ است.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'یادت باشد: ابزارهای این اپ آفلاین هم کار می‌کنند، چون تصمیم مالی سر زبانِ اینترنت نیست. داده‌هایت مال خودت است و رمزگذاری محلی اختیاری هم دارد.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m1-neuro'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m1-neuro',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'خرج تکانشی معمولاً نتیجه‌ی چیست؟',
                            'options' => [
                                "ضعف اخلاقی",
                                "سیم‌کشی مغز هیجانی برای پاداش فوری",
                                "بی‌حوصلگی از اپ"
                            ],
                            'correct' => 1,
                            'explanation' => 'نوروفایننس: طراحی محیط (مثل فهرست صبر) مؤثرتر از سرزنش خود است.'
                        ],
                        [
                            'prompt' => 'حداقل الزامی ضربه‌گیر چند ماه هزینه‌ی ضروری است؟',
                            'options' => [
                                "۱ ماه",
                                "۳ ماه",
                                "۱۲ ماه"
                            ],
                            'correct' => 1,
                            'explanation' => 'پارامتر shock.min_months = ۳؛ ۶ ماه حالت کامل است.'
                        ],
                        [
                            'prompt' => 'نردبان ضربه‌گیر از کجا شروع می‌شود؟',
                            'options' => [
                                "۹۰ روز",
                                "۷ روز",
                                "یک‌سال"
                            ],
                            'correct' => 1,
                            'explanation' => '۷ → ۳۰ → ۹۰ → ۱۸۰ روز؛ قدم کوچک اول، برد ذهنی می‌سازد.'
                        ]
                    ]
                ]
            ]
        ],
        'already_know_quiz' => [
            'key' => 'quiz-m1-already',
            'scope' => 'already_know',
            'pass_score_pct' => 70,
            'questions' => [
                [
                    'prompt' => 'ترتیب گره‌های چارت رستگاری مالی کدام است؟',
                    'options' => [
                        "هزینه ← درآمد ← هدف",
                        "داده ← ضربه‌گیر ← هدف ← درآمد کافی",
                        "سرمایه‌گذاری ← ضربه‌گیر ← هزینه"
                    ],
                    'correct' => 1,
                    'explanation' => 'از پایین به بالا: داده، ثبت‌ها، ضربه‌گیر، نشتی، تازگی دارایی، هدف، درآمد کافی.'
                ],
                [
                    'prompt' => 'عدد آزادی مالی چند برابر هزینه‌ی سالانه است؟',
                    'options' => [
                        "۱۰ برابر",
                        "۲۵ برابر",
                        "۵۰ برابر"
                    ],
                    'correct' => 1,
                    'explanation' => 'ضریب ۲۵ با بازده ۵٪ → پوشش ۱۲۵٪ هزینه.'
                ],
                [
                    'prompt' => 'نقش ضربه‌گیر در لحظه‌ی بحران چیست؟',
                    'options' => [
                        "فاصله بین تو و تصمیم‌های ویرانگر",
                        "ابزار سرمایه‌گذاری پرسود",
                        "جایگزین بیمه"
                    ],
                    'correct' => 0,
                    'explanation' => 'ضربه‌گیر مجبور به فروش اضطراری یا وام فوری را از بین می‌برد.'
                ]
            ]
        ]
    ],
    [
        'slug' => 'm2',
        'kind' => 'core_module',
        'module_code' => 'M2',
        'order' => 2,
        'status' => 'published',
        'content_version' => 1,
        'reviewed_at' => '2026-11-18',
        'level_hint' => null,
        'lessons' => [
            [
                'slug' => 'm2-what',
                'duration_min' => 6,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'باور جمله‌ای نیست که فقط می‌گویی؛ فیلتری است که واقعیت را از آن می‌بینی. «من آدمِ پس‌انداز نیستم» یا «پول آدم خوب را خراب می‌کند» تصمیم‌های مالی روزانه‌ات را از پشت صحنه هدایت می‌کنند. اولین قدم، شنیدن صدای این باورهاست.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m2-what'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m2-what',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'باور مالی چیست؟',
                            'options' => [
                                "یک تصمیم حسابداری",
                                "فیلتری که نگاه به پول را شکل می‌دهد",
                                "نوعی بیمه"
                            ],
                            'correct' => 1,
                            'explanation' => 'باور، تجربه‌ی واقعی را از پشت صحنه تفسیر می‌کند.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm2-power',
                'duration_min' => 6,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'قدرت باور در خودگواهی‌اش است: باورِ «من نمی‌توانم» فرصت‌های واضح را نامرئی می‌کند و باورِ «می‌توانم یاد بگیرم» همان فرصت‌ها را برجسته می‌کند. مغز شواهد تأییدکننده جمع می‌کند — چه به نفعت باشد چه علیهت.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m2-power'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m2-power',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'باور چطور روی فرصت‌ها اثر می‌کند؟',
                            'options' => [
                                "فرصت‌ها را حذف نمی‌کند، فقط نامرئی می‌کند",
                                "هیچ اثری ندارد",
                                "سرمایه‌گذاری را ممنوع می‌کند"
                            ],
                            'correct' => 0,
                            'explanation' => 'فیلتر توجه، شواهد تأییدکننده جمع می‌کند.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm2-origin',
                'duration_min' => 6,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'بیشتر باورهای مالی در کودکی نصب شده‌اند: جملاتی که درباره‌ی پول شنیدیم، رفتارهایی که دیدیم. چون نصب قدیمی است، قداست ندارد — فقط عادت است. دیدن منشأ، اولین بار آن را «قابل تغییر» می‌کند.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m2-origin'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m2-origin',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'منشأ اغلب باورهای مالی کجاست؟',
                            'options' => [
                                "محاسبات دقیق",
                                "تجربه‌های کودکی و خانواده",
                                "قوانین بانک"
                            ],
                            'correct' => 1,
                            'explanation' => 'نصب قدیمی ≠ حقیقت مطلق؛ قابل بازنویسی است.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm2-choose',
                'duration_min' => 6,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'کدام باور را عوض کنیم؟ معیار ساده است: باوری که (۱) درد روزانه می‌سازد، (۲) شواهد واقعی علیهش داریم و (۳) جایگزین بهتری برایش داریم. اولویت با باورهایی است که مستقیم روی جریان نقدی اثر می‌گذارند.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m2-choose'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m2-choose',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'معیار انتخاب باور برای تغییر چیست؟',
                            'options' => [
                                "قدیمی‌ترین باور",
                                "باوردرددار با شواهد علیه و جایگزین بهتر",
                                "باور بقیه درباره‌ی ما"
                            ],
                            'correct' => 1,
                            'explanation' => 'اثر روزانه + شواهد + جایگزین = بهترین هدف تغییر.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm2-brain',
                'duration_min' => 8,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'روش پنج‌مرحله‌ای تغییر باور (B-R-A-I-N): مرور (باور را دقیق بنویس) ← ارزیابی عمیق (شواهد له و علیه + هزینه‌ی نگه‌داشتنش) ← حمله (چالش شواهد) ← نصب (باور جایگزین را بساز) ← پرورش (با مثال و اقدام روزمره تقویتش کن). دفتر باورهای این اپ دقیقاً همین مسیر را قدم‌به‌قدم همراهی می‌کند.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.beliefs',
                        'body' => 'اولین باورت را در دفتر باورها ثبت کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m2-brain'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m2-brain',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'مرحله‌ی «نصب» در روش پنج‌مرحله‌ای یعنی چه؟',
                            'options' => [
                                "نصب یک اپ جدید",
                                "ساختن و تمرین باور جایگزین",
                                "ثبت بدهی"
                            ],
                            'correct' => 1,
                            'explanation' => 'نصب = جایگزینی باور؛ پرورش با مثال و اقدام تثبیتش می‌کند.'
                        ]
                    ]
                ]
            ]
        ],
        'already_know_quiz' => [
            'key' => 'quiz-m2-already',
            'scope' => 'already_know',
            'pass_score_pct' => 70,
            'questions' => [
                [
                    'prompt' => 'پنج مرحله‌ی تغییر باور کدام است؟',
                    'options' => [
                        "مرور، ارزیابی، حمله، نصب، پرورش",
                        "خرید، فروش، سود، ضرر، توقف",
                        "اهداف، بودجه، بدهی، دارایی، گزارش"
                    ],
                    'correct' => 0,
                    'explanation' => 'همان مسیر دفتر باورها.'
                ]
            ]
        ]
    ],
    [
        'slug' => 'm3',
        'kind' => 'core_module',
        'module_code' => 'M3',
        'order' => 3,
        'status' => 'published',
        'content_version' => 1,
        'reviewed_at' => '2026-11-18',
        'level_hint' => null,
        'lessons' => [
            [
                'slug' => 'm3-budget',
                'duration_min' => 8,
                'status' => 'published',
                'session_hint' => 3,
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'قاعده‌ی ۵۰/۳۰/۲۰ ساده‌ترین نقطه‌ی شروع بودجه‌بندی است: ۵۰٪ نیاز، ۳۰٪ خواسته، ۲۰٪ پس‌انداز. در این اپ بودجه با «یک لمس» از روی درآمدت ساخته می‌شود و درصدها کاملاً قابل شخصی‌سازی‌اند — قاعده نقطه‌ی شروع است، نه حکم.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'ارزش خالص یک ساعت زندگی یعنی: (درآمد ماهانه − هزینه‌ی ضروریِ شغل) ÷ ساعت‌های کاری. هر خرید را به ساعت تبدیل کن: «این گوشی ۱۲۰ ساعت از عمر من است». این ترجمه، تصمیم خرید را از هیجان به آگاهی می‌آورد.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.budget',
                        'body' => 'بودجه‌ی ماه خودت را با یک لمس بساز.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.hour-value',
                        'body' => 'ارزش ساعت زندگی‌ات را حساب کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m3-budget'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m3-budget',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'بخش‌های قاعده‌ی ۵۰/۳۰/۲۰ کدام‌اند؟',
                            'options' => [
                                "۵۰ نیاز، ۳۰ خواسته، ۲۰ پس‌انداز",
                                "۵۰ پس‌انداز، ۳۰ نیاز، ۲۰ خواسته",
                                "همه هزینه"
                            ],
                            'correct' => 0,
                            'explanation' => 'قاعده‌ی پیش‌فرض؛ قابل شخصی‌سازی در اپ.'
                        ],
                        [
                            'prompt' => 'ارزش خالص یک ساعت چطور محاسبه می‌شود؟',
                            'options' => [
                                "درآمد ÷ ساعت",
                                "(درآمد − هزینه‌ی ضروری شغل) ÷ ساعت کاری",
                                "هزینه ÷ روز"
                            ],
                            'correct' => 1,
                            'explanation' => 'فرمول ۵٫۶ سند.'
                        ]
                    ]
                ]
            ],
            [
                'slug' => 'm3-leaks',
                'duration_min' => 8,
                'status' => 'published',
                'session_hint' => 4,
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'نشتی‌گیری یعنی پیدا کردن پولی که بدون لذت واقعی خارج می‌شود: اشتراک‌های فراموش‌شده، قبض‌های بی‌فایده، خریدهای تکانشی و تورمِ سبک زندگی. این اپ نشتی‌گیری را مثل یک گفتگوی کوتاه طراحی کرده — نه یک جدول طولانی حسابداری.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'مهار خرید تکانشی با «فهرست صبر» کار می‌کند: خواسته را ثبت کن، ۲۴ ساعت صبر کن و بعد تصمیم بگیر. بیشترِ خواسته‌های تکانشی در این فاصله محو می‌شوند. فهرست «خوشحالی‌های ارزان» هم جایگزین‌های لذت‌بخش و کم‌هزینه را پیش رو می‌گذارد.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.leak-audit',
                        'body' => 'اولین جلسه‌ی نشتی‌گیری‌ات را شروع کن.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.impulse-hold',
                        'body' => 'یک خواسته‌ی تکانشی را به فهرست صبر اضافه کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m3-leaks'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m3-leaks',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'یافته‌های نشتی‌گیری چه تصمیم‌هایی می‌گیرند؟',
                            'options' => [
                                "فقط حذف کامل",
                                "لغو / کاهش / نگه‌داشتن",
                                "فقط گزارش"
                            ],
                            'correct' => 1,
                            'explanation' => 'هر یافته با صرفه‌جویی ماهانه‌ی برآوردی ثبت می‌شود.'
                        ],
                        [
                            'prompt' => 'مهلت پیش‌فرض فهرست صبر چقدر است؟',
                            'options' => [
                                "۲۴ ساعت",
                                "یک هفته",
                                "یک دقیقه"
                            ],
                            'correct' => 0,
                            'explanation' => 'پارامتر impulse.hold_hours = ۲۴؛ قابل تغییر توسط ادمین.'
                        ]
                    ]
                ]
            ]
        ],
        'already_know_quiz' => [
            'key' => 'quiz-m3-already',
            'scope' => 'already_know',
            'pass_score_pct' => 70,
            'questions' => [
                [
                    'prompt' => 'نشتی‌گیری در این اپ شبیه چیست؟',
                    'options' => [
                        "جدول حسابداری طولانی",
                        "یک گفتگوی کوتاه و راهنما",
                        "امتحان جامع"
                    ],
                    'correct' => 1,
                    'explanation' => 'طراحی گفتگومحور برای کاهش بار ذهنی.'
                ],
                [
                    'prompt' => 'فهرست صبر برای چیست؟',
                    'options' => [
                        "یادآوری پرداخت قبض",
                        "مهار خرید تکانشی با فاصله‌ی زمانی",
                        "ثبت درآمد"
                    ],
                    'correct' => 1,
                    'explanation' => 'فاصله = فرصت تصمیم آگاهانه.'
                ]
            ]
        ]
    ],
    [
        'slug' => 'm4',
        'kind' => 'core_module',
        'module_code' => 'M4',
        'order' => 4,
        'status' => 'published',
        'content_version' => 1,
        'reviewed_at' => '2026-11-18',
        'level_hint' => null,
        'lessons' => [
            [
                'slug' => 'm4-intro',
                'duration_min' => 9,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'چهار مسیر درآمدی داری: جایگاه شغلی دارم (کارمندی)، صاحب شغلم (خویش‌فرما)، سیستم دارم (کسب‌وکار) و پول دارم (سرمایه‌گذار). هیچ مسیری شرافت بیشتری ندارد؛ هر کدام ریسک، زمان تا درآمد و پیش‌نیازهای خودش را دارد. برنامه‌ی افزایش درآمد این اپ، مسیر فعلی و هدف را به قدم‌های کوچک و زمان‌دار تبدیل می‌کند.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'قبل از پریدن، «آزمون بدترین حالت» را ببین: اگر قصد رها کردن شغلی داری و ضربه‌گیرت هنوز به حداقل الزامی (۳ ماه) نرسیده، اپ با دلیل هشدار ملایم می‌دهد — تصمیم با خودت است، اما با چشم باز. ماشین‌حساب جتیزون هم فشار مالی مسیر جدید را عدد می‌دهد: درآمد فعلی ÷ میانگین درآمد ۳ ماه کار جدید.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'برای کسب‌وکار، فلوچارت سقراطی ۱۲ پیش‌نیاز را یکی‌یکی می‌پرسد: دارمش؟ ضروری است؟ از کسی می‌شود گرفت؟ خودم جور می‌کنم؟ خروجی: «شروع می‌کنم» با فهرست باید-بسازم‌ها، یا صبر آگاهانه.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.income-plan',
                        'body' => 'برنامه‌ی افزایش درآمدت را بساز.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.jitzon',
                        'body' => 'جتیزون مسیر جدیدت را حساب کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m4-intro'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m4-intro',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'چهار مسیر درآمدی کدام‌اند؟',
                            'options' => [
                                "کارمندی، خویش‌فرما، کسب‌وکار، سرمایه‌گذار",
                                "طلا، دلار، سکه، مسکن",
                                "حقوق، پاداش، اضافه‌کاری، وام"
                            ],
                            'correct' => 0,
                            'explanation' => 'چهار مسیر با توضیح یک‌خطی در اپ.'
                        ],
                        [
                            'prompt' => 'آزمون بدترین حالت چه زمانی هشدار می‌دهد؟',
                            'options' => [
                                "همیشه",
                                "قصد رها کردن شغل + ضربه‌گیر < ۳ ماه",
                                "وقت درآمد صفر"
                            ],
                            'correct' => 1,
                            'explanation' => 'هشدار ملایم با دلیل، تصمیم با کاربر.'
                        ],
                        [
                            'prompt' => 'جتیزون چه چیزی را می‌سنجد؟',
                            'options' => [
                                "فشار مالی مسیر جدید نسبت به درآمد فعلی",
                                "ریسک بیمه",
                                "سود سبد"
                            ],
                            'correct' => 0,
                            'explanation' => 'N = درآمد فعلی ÷ میانگین درآمد ۳ ماه کار جدید.'
                        ]
                    ]
                ]
            ]
        ],
        'already_know_quiz' => [
            'key' => 'quiz-m4-already',
            'scope' => 'already_know',
            'pass_score_pct' => 70,
            'questions' => [
                [
                    'prompt' => 'خروجی فلوچارت سقراطی چیست؟',
                    'options' => [
                        "شروع + فهرست باید-بسازم‌ها یا صبر آگاهانه",
                        "یک وام",
                        "یک بیمه‌نامه"
                    ],
                    'correct' => 0,
                    'explanation' => 'برای هر ۱۲ پیش‌نیاز: دارم/ضروری/قرض/می‌سازم.'
                ]
            ]
        ]
    ],
    [
        'slug' => 'm5',
        'kind' => 'core_module',
        'module_code' => 'M5',
        'order' => 5,
        'status' => 'published',
        'content_version' => 1,
        'reviewed_at' => '2026-11-18',
        'level_hint' => null,
        'lessons' => [
            [
                'slug' => 'm5-intro',
                'duration_min' => 9,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'قبل از هر سرمایه‌گذاری سه سؤال باید روشن باشد: هدف (برای چه؟)، افق (کِی لازمش دارم؟) و تحمل نوسان (چقدر افت را می‌توانم خاموش تحمل کنم؟). بدون این سه، هر خرید فقط «دلالی» است — خرید و فروش بر امید، نه برنامه.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'چک‌لیست پیش از سرمایه‌گذاری در این اپ بخشی از جواب‌هایش را خودش از داده‌هایت می‌گیرد: ضربه‌گیر کامل است؟ بدهی پرهزینه‌ی فعالی داری؟ هدف مشخص کردی؟ مورد ناقص ممنوعیت نیست؛ توصیه‌ی ملایم با دلیل است.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'سبد هدف یعنی برای هر کلاس دارایی (طلا، سهام، سپرده، ارز…) درصد هدف و بازه‌ی مجاز تعیین می‌کنی و اپ انحراف سبد واقعی را باهاش مقایسه می‌کند. قاعده‌ی سیو سود هم از قبل نوشته می‌شود: «اگر بازده به X٪ رسید، این کار را می‌کنم» — تا در اوج هیجان، تصمیم از پیشِ نوشته‌شده اجرا شود.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'این اپ توصیه‌ی خرید و فروش نمی‌دهد و به هیچ کارگازی لینک نمی‌دهد؛ معرفی بازارها صرفاً آموزشی است و هر صفحه سلب مسئولیت ثابت دارد. سرمایه‌گذاری همیشه با ریسک است و مسئولیت تصمیم با خودت است.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.portfolio',
                        'body' => 'سبد هدف خودت را تعریف کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-m5-intro'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-m5-intro',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'سه سؤال پیش از سرمایه‌گذاری کدام‌اند؟',
                            'options' => [
                                "هدف، افق، تحمل نوسان",
                                "قیمت، حجم، کارمزد",
                                "وام، بیمه، اجاره"
                            ],
                            'correct' => 0,
                            'explanation' => 'هدف/افق/ریسک قبل از هر خرید.'
                        ],
                        [
                            'prompt' => 'تفاوت «سرمایه‌گذاری» و «دلالی» چیست؟',
                            'options' => [
                                "مبلغ",
                                "برنامه‌ی از پیش نوشته‌شده به جای تصمیم هیجانی",
                                "کارگزار"
                            ],
                            'correct' => 1,
                            'explanation' => 'سرمایه‌گذاری = برنامه؛ دلالی = خریدوفروش بر امید.'
                        ],
                        [
                            'prompt' => 'اگر مورد چک‌لیست ناقص باشد چه می‌شود؟',
                            'options' => [
                                "مسدود می‌شوم",
                                "توصیه‌ی ملایم با دلیل می‌بینم",
                                "پیامک انذار"
                            ],
                            'correct' => 1,
                            'explanation' => 'ممنوعیت نیست؛ توصیه با دلیل (D6).'
                        ]
                    ]
                ]
            ]
        ],
        'already_know_quiz' => [
            'key' => 'quiz-m5-already',
            'scope' => 'already_know',
            'pass_score_pct' => 70,
            'questions' => [
                [
                    'prompt' => 'سبد هدف چیست؟',
                    'options' => [
                        "درصد هدف و بازه‌ی مجاز برای هر کلاس دارایی",
                        "فهرست سهام برتر",
                        "پیشنهاد کارگزار"
                    ],
                    'correct' => 0,
                    'explanation' => 'و مقایسه‌ی پیوسته با ترکیب واقعی.'
                ]
            ]
        ]
    ],
    [
        'slug' => 'lib-debt',
        'kind' => 'standalone',
        'title' => 'وقتی بدهکاریم — راهنمای آرام بدهی',
        'level_hint' => 2,
        'tags' => [
            "topic:debt",
            "level:2",
            "tool:debts"
        ],
        'status' => 'published',
        'reviewed_at' => '2026-11-15',
        'duration_min' => 7,
        'summary' => 'بدهی شکست نیست، یک وضعیت قابل مدیریت است. روش مرحله‌ای: توقف خونریزی ← فهرست کامل بدهی‌ها ← مرتب‌سازی نرخ بهره ← حداقل‌ها + مازاد روی گران‌ترین ← جشن هر بدهی بسته‌شده.',
        'lessons' => [
            [
                'slug' => 'lib-debt-1',
                'duration_min' => 7,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'اول از همه: نفس عمیق. بدهی یک اتفاق مالی است، نه هویت اخلاقی تو. قدم اول توقف خونریزی است — هیچ بدهی تازه‌ای اضافه نکن (به‌جز جابه‌جایی عمدی برای کاهش نرخ).'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'قدم دوم، دیدن کامل تصویر است: در اپ همه‌ی بدهی‌ها را با مانده، قسط و سررسید ثبت کن. مبهم بودن اضطراب‌آفرین‌تر از خود بدهی است؛ عددِ دیده‌شده قابل حمله است.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'قدم سوم، اولویت: بدهی‌های گران (کارت اعتباری، وام‌های سنگین) معمولاً اول باید بروند؛ قسط‌های حداقل همه را نگه دار و هر مازادی را روی گران‌ترین بگذار. هر قسط پرداختی را در اپ ثبت کن تا مانده و «پایان بدهی» واقعی ببینی — شمارش معکوس، انگیزه است.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.debts',
                        'body' => 'بدهی‌هایت را ثبت کن و اولین قسط را علامت بزن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-lib-debt'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-lib-debt',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'اولین قدم مدیریت بدهی چیست؟',
                            'options' => [
                                "وام جدید برای تسویه‌ی قدیمی",
                                "توقف خونریزی (بدهی تازه ممنوع)",
                                "پنهان کردن صورت‌حساب‌ها"
                            ],
                            'correct' => 1,
                            'explanation' => 'بدون توقف خونریزی، سطل سوراخ پر نمی‌شود.'
                        ]
                    ]
                ]
            ]
        ]
    ],
    [
        'slug' => 'lib-insurance',
        'kind' => 'standalone',
        'title' => 'بیمه — سپر، نه سرمایه‌گذاری',
        'level_hint' => 3,
        'tags' => [
            "topic:insurance",
            "level:3"
        ],
        'status' => 'published',
        'reviewed_at' => '2026-11-15',
        'duration_min' => 6,
        'summary' => 'بیمه برای جبران خسارت‌های بزرگ و کم‌احتمال است، نه پس‌انداز. قاعده‌ی ساده: خسارت کوچک و پرتکرار را خودت مدیریت کن؛ خسارت ویرانگر را بیمه کن و سراغ بیمه‌های پس‌اندازی با کمیسیون بالا محتاط باش.',
        'lessons' => [
            [
                'slug' => 'lib-insurance-1',
                'duration_min' => 6,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'قاعده‌ی طلایی: بیمه برای «خسارتی که نمی‌توانی تحمل کنی» است. حذیف بیمه‌ی درمانِ فاجعه‌آمیز برای پس‌انداز کمیسیون، پیمانه‌ی بردن پله‌ی دوم است.'
                    ],
                    [
                        'type' => 'text',
                        'body' => 'مقایسه‌ی بیمه‌نامه‌ها را روی سه چیز بگذار: سقف پوشش واقعی، استثنائات و سابقه‌ی پرداخت خسارت بیمه‌گر. متن تبلیغات ملاک نیست.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-lib-insurance'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-lib-insurance',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'چه چیزی را باید بیمه کرد؟',
                            'options' => [
                                "همه‌چیز",
                                "خسارت‌های ویرانگر و کم‌احتمال",
                                "خریدهای روزمره"
                            ],
                            'correct' => 1,
                            'explanation' => 'ریسک کوچک را نگه دار، ریسک ویرانگر را منتقل کن.'
                        ]
                    ]
                ]
            ]
        ]
    ],
    [
        'slug' => 'lib-loan',
        'kind' => 'standalone',
        'title' => 'وام — قبل از امضا',
        'level_hint' => 2,
        'tags' => [
            "topic:loan",
            "level:2"
        ],
        'status' => 'published',
        'reviewed_at' => '2026-11-15',
        'duration_min' => 5,
        'summary' => 'قبل از امضای هر وام، چهار عدد را حساب کن: نرخ مؤثر، جمع پرداختی، سهم قسط از درآمد (حداکثر ۳۰٪) و هزینه‌ی دیرکرد. وام خوب ابزار است؛ وام بد چرخ خیاطی برای دستِ گیرافتاده.',
        'lessons' => [
            [
                'slug' => 'lib-loan-1',
                'duration_min' => 5,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'قسط ماهانه را همیشه کنار درآمد ببین، نه کنار مبلغ وام. قاعده‌ی رایج: کل اقساط ≤ ۳۰٪ درآمد ماهانه. بیشتر از این، حساسیت زندگی‌ات به هر شوک کوچک را چند برابر می‌کند.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-lib-loan'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-lib-loan',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'سقف سالم برای مجموع اقساط نسبت به درآمد؟',
                            'options' => [
                                "۳۰٪",
                                "۷۰٪",
                                "۱۰۰٪"
                            ],
                            'correct' => 0,
                            'explanation' => 'قاعده‌ی رایج ≤ ۳۰٪.'
                        ]
                    ]
                ]
            ]
        ]
    ],
    [
        'slug' => 'lib-kids',
        'kind' => 'standalone',
        'title' => 'سواد مالی کودکان',
        'level_hint' => 6,
        'tags' => [
            "topic:kids",
            "level:6"
        ],
        'status' => 'published',
        'reviewed_at' => '2026-11-15',
        'duration_min' => 5,
        'summary' => 'کودکان پول را از رفتار می‌آموزند، نه از نصیحت. سه پکی: خرچه‌ی شفاف، پول توجیبی منظم و «صبر کن و بعد بخر». involved کردنشان در یک تصمیم کوچک خانوادگی، ده کتاب مؤثرتر است.',
        'lessons' => [
            [
                'slug' => 'lib-kids-1',
                'duration_min' => 5,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'برای کودکان، پول باید لمس‌شدنی و قابل تقسیم باشد: خرچه‌ی شفاف (دیدن رشد)، سه ظرف «خرج/خرچه/هدیه» و اجازه‌ی اشتباه کوچک با پول کم. قسطِ حاصل از تصمیم خوب را با هم جشن بگیرید.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-lib-kids'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-lib-kids',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'کودکان سواد مالی را از کجا می‌آموزند؟',
                            'options' => [
                                "از نصیحت",
                                "از مشاهده‌ی رفتار و تجربه‌ی کوچک",
                                "از کتاب درسی"
                            ],
                            'correct' => 1,
                            'explanation' => 'رفتار والدین، قوی‌ترین آموزش است.'
                        ]
                    ]
                ]
            ]
        ]
    ],
    [
        'slug' => 'lib-negotiation',
        'kind' => 'standalone',
        'title' => 'چانه‌زنی — قیمت همه‌چیز توافق‌پذیر است',
        'level_hint' => 3,
        'tags' => [
            "topic:negotiation"
        ],
        'status' => 'draft',
        'summary' => 'آماده‌سازی، گزینه‌ی دوم و سکوت؛ سه ابزار اصلی چانه‌زنی روزمره.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-anxiety',
        'kind' => 'standalone',
        'title' => 'اضطراب مالی',
        'level_hint' => 2,
        'tags' => [
            "topic:anxiety",
            "level:2"
        ],
        'status' => 'draft',
        'summary' => 'چطور اضطراب پول را با عدد و مرز مدیریت کنیم؛ نفس، عدد، قدم.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-global',
        'kind' => 'standalone',
        'title' => 'بازارهای جهانی',
        'level_hint' => 5,
        'tags' => [
            "topic:global",
            "level:5"
        ],
        'status' => 'draft',
        'summary' => 'نرخ بهره، تورم و دلار؛ چطور خبرهای جهانی کیف پول تو را لمس می‌کنند.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-idealjob',
        'kind' => 'standalone',
        'title' => 'شغل ایده‌آل',
        'level_hint' => 6,
        'tags' => [
            "topic:career",
            "level:6"
        ],
        'status' => 'draft',
        'summary' => 'از «هر شغلی» تا «شغلِ من»: معیارهای سه‌گانه انتخاب.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-eco-travel',
        'kind' => 'standalone',
        'title' => 'سفر اقتصادی',
        'level_hint' => 6,
        'tags' => [
            "topic:travel",
            "level:6"
        ],
        'status' => 'draft',
        'summary' => 'سفر خوب با بودجه‌ی مشخص: اول تجربه، بعد لوکس.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-ipo',
        'kind' => 'standalone',
        'title' => 'عرضه‌ی اولیه (IPO)',
        'level_hint' => 5,
        'tags' => [
            "topic:ipo",
            "level:5"
        ],
        'status' => 'draft',
        'summary' => 'هیجان روز اول؛ ریسک‌های پنهان عرضه‌های اولیه.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-property',
        'kind' => 'standalone',
        'title' => 'خرید ملک',
        'level_hint' => 5,
        'tags' => [
            "topic:property",
            "level:5"
        ],
        'status' => 'draft',
        'summary' => 'خانه‌ی شخصی مصرفی است یا دارایی؟ محاسبه‌ی واقعی مالکیت.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-goals',
        'kind' => 'standalone',
        'title' => 'هدف‌گذاری مالی',
        'level_hint' => 1,
        'tags' => [
            "topic:goals",
            "level:1"
        ],
        'status' => 'published',
        'reviewed_at' => '2026-11-15',
        'duration_min' => 4,
        'summary' => 'هدف خوبِ مالی: عدد دارد، تاریخ دارد و قسط ماهانه دارد. بدون این سه، آرزوست نه هدف.',
        'lessons' => [
            [
                'slug' => 'lib-goals-1',
                'duration_min' => 4,
                'status' => 'published',
                'blocks' => [
                    [
                        'type' => 'text',
                        'body' => 'فرمول هدف: «تا [تاریخ]، [مقدار] برای [چی] جمع می‌کنم؛ قسط ماهانه [X]». مشاوره‌ی کوتاه اپ همین فرمول را با چند سؤال ساده برایت می‌سازد.'
                    ],
                    [
                        'type' => 'exercise',
                        'tool_key' => 'tool.goals',
                        'body' => 'اولین هدف عدددار خودت را ثبت کن.'
                    ],
                    [
                        'type' => 'quiz_ref',
                        'quiz' => 'quiz-lib-goals'
                    ]
                ],
                'quiz' => [
                    'key' => 'quiz-lib-goals',
                    'pass_score_pct' => 70,
                    'questions' => [
                        [
                            'prompt' => 'هدف مالی خوب چه چیزهایی دارد؟',
                            'options' => [
                                "عدد، تاریخ، قسط ماهانه",
                                "فقط آرزو",
                                "عکس روی اینستاگرام"
                            ],
                            'correct' => 0,
                            'explanation' => 'سه‌گانه‌ی هدف قابل‌پیگیری.'
                        ]
                    ]
                ]
            ]
        ]
    ],
    [
        'slug' => 'lib-habits',
        'kind' => 'standalone',
        'title' => 'عادت‌های ثروت‌ساز',
        'level_hint' => 3,
        'tags' => [
            "topic:habits",
            "level:3"
        ],
        'status' => 'draft',
        'summary' => 'عادت‌های کوچکی که اثر مرکب می‌سازند؛ خودکار‌سازی، نه اراده.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-legal',
        'kind' => 'standalone',
        'title' => 'نکات حقوقی پول',
        'level_hint' => 4,
        'tags' => [
            "topic:legal",
            "level:4"
        ],
        'status' => 'draft',
        'summary' => 'قرارداد، چک، سفته؛ حداقل‌هایی که باید بدانیم.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-risk',
        'kind' => 'standalone',
        'title' => 'ریسک مالی',
        'level_hint' => 4,
        'tags' => [
            "topic:risk",
            "level:4"
        ],
        'status' => 'draft',
        'summary' => 'ریسک را نمی‌شود حذف کرد؛ می‌شود اندازه‌اش را شناخت و تقسیمش کرد.',
        'lessons' => []
    ],
    [
        'slug' => 'lib-market-intro',
        'kind' => 'standalone',
        'title' => 'معرفی بازارها',
        'level_hint' => 5,
        'tags' => [
            "topic:markets",
            "level:5"
        ],
        'status' => 'draft',
        'summary' => 'بورس، طلا، ارز، مسکن؛ برای هرکدام منطق قیمت‌گذاری متفاوت است.',
        'lessons' => []
    ]
];
        foreach ($trainings as $tr) {
            $training = Training::firstOrCreate(['slug' => $tr['slug']], [
                'id' => (string) Str::uuid(), 'kind' => $tr['kind'] ?? 'standalone',
                'module_code' => $tr['module_code'] ?? null, 'title' => $tr['title'] ?? $tr['slug'],
                'summary' => $tr['summary'] ?? null, 'sort_order' => $tr['order'] ?? 0,
                'status' => $tr['status'] ?? 'draft', 'content_version' => $tr['content_version'] ?? 1,
                'reviewed_at' => $tr['reviewed_at'] ?? null,
            ]);
            foreach ($tr['lessons'] ?? [] as $i => $l) {
                $lesson = Lesson::firstOrCreate(['slug' => $l['slug']], [
                    'id' => (string) Str::uuid(), 'training_id' => $training->id,
                    'duration_min' => $l['duration_min'] ?? 5, 'status' => $l['status'] ?? 'draft', 'sort_order' => $i,
                ]);
                foreach ($l['blocks'] ?? [] as $j => $b) {
                    LessonBlock::firstOrCreate([
                        'lesson_id' => $lesson->id, 'sort_order' => $j, 'type' => $b['type'],
                    ], ['id' => (string) Str::uuid(), 'payload' => json_encode($b, JSON_UNESCAPED_UNICODE)]);
                }
                if (!empty($l['quiz'])) {
                    $quiz = Quiz::firstOrCreate(['key' => $l['quiz']['key']], [
                        'id' => (string) Str::uuid(), 'lesson_id' => $lesson->id,
                        'scope' => $l['quiz']['scope'] ?? 'lesson', 'pass_score_pct' => $l['quiz']['pass_score_pct'] ?? 70,
                    ]);
                    foreach ($l['quiz']['questions'] as $q => $question) {
                        QuizQuestion::firstOrCreate(['quiz_id' => $quiz->id, 'sort_order' => $q], [
                            'id' => (string) Str::uuid(), 'prompt' => $question['prompt'],
                            'options' => json_encode($question['options'], JSON_UNESCAPED_UNICODE),
                            'correct_index' => $question['correct'], 'explanation' => $question['explanation'] ?? null,
                        ]);
                    }
                }
            }
            if (!empty($tr['already_know_quiz'])) {
                $aq = $tr['already_know_quiz'];
                $quiz = Quiz::firstOrCreate(['key' => $aq['key']], [
                    'id' => (string) Str::uuid(), 'lesson_id' => null,
                    'scope' => 'already_know', 'pass_score_pct' => $aq['pass_score_pct'] ?? 70,
                ]);
                foreach ($aq['questions'] as $q => $question) {
                    QuizQuestion::firstOrCreate(['quiz_id' => $quiz->id, 'sort_order' => $q], [
                        'id' => (string) Str::uuid(), 'prompt' => $question['prompt'],
                        'options' => json_encode($question['options'], JSON_UNESCAPED_UNICODE),
                        'correct_index' => $question['correct'], 'explanation' => $question['explanation'] ?? null,
                    ]);
                }
            }
        }
    }
}

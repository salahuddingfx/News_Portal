<?php

/**
 * Seed the `settings` table with the frontend's current static defaults
 * (navbar, footer, contact, brand, team …) so the admin panel has real
 * values to edit from day one.
 *
 * Usage:  php bin/seed-settings.php [--force]
 *         --force re-seeds even if a key already exists (overwrites edits!)
 */

require __DIR__ . '/../vendor/autoload.php';

use App\Config;
use App\Database;
use App\Settings;

Config::load(__DIR__ . '/../.env');
$force = in_array('--force', array_slice($argv, 1), true);

$defaults = array(

    // ---------------------------------------------------------------- brand
    'brand' => array(
        'logoLight'   => '/media/logoLight.png',
        'logoDark'    => '/media/logoDark.png',
        'siteName'    => "The Focus Cox's Bazar",
        'siteNameBn'  => 'কক্সবাজার ফোকাস',
        'tagline'     => 'The Home of Meaningful News',
        'editor'      => 'এইচএম ফরিদুল আলম শাহীন',
        'email'       => 'info@focuscoxsbazar.com',
        'careerEmail' => 'hr@focuscoxsbazar.com',
        'facebook'    => 'https://www.facebook.com/profile.php?id=61592006015417',
    ),

    // ------------------------------------------------------------------ nav
    'nav' => array(
        'categories' => array(
            array('name' => 'প্রচ্ছদ', 'slug' => 'home', 'href' => '/', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'কক্সবাজার', 'slug' => 'কক্সবাজার', 'href' => '/topic/কক্সবাজার', 'enabled' => true,
                'subcategories' => array('কক্সবাজার সদর', 'উখিয়া', 'টেকনাফ', 'চকরিয়া', 'রামু', 'মহেশখালী', 'কুতুবদিয়া', 'পেকুয়া', 'ঈদগাঁও')),
            array('name' => 'চট্টগ্রাম', 'slug' => 'চট্টগ্রাম', 'href' => '/topic/চট্টগ্রাম', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'জাতীয়', 'slug' => 'জাতীয়', 'href' => '/topic/জাতীয়', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'আন্তর্জাতিক', 'slug' => 'আন্তর্জাতিক', 'href' => '/topic/আন্তর্জাতিক', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'রাজনীতি', 'slug' => 'রাজনীতি', 'href' => '/topic/রাজনীতি', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'জলবায়ু ও পরিবেশ', 'slug' => 'জলবায়ু', 'href' => '/topic/জলবায়ু', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'শিক্ষা', 'slug' => 'শিক্ষা', 'href' => '/topic/শিক্ষা', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'খেলাধুলা', 'slug' => 'খেলাধুলা', 'href' => '/topic/খেলাধুলা', 'subcategories' => array(), 'enabled' => true),
            array('name' => 'বিনোদন', 'slug' => 'বিনোদন', 'href' => '/topic/বিনোদন', 'subcategories' => array(), 'enabled' => true),
        ),
        'more' => array(
            array('name' => 'মেধাবৃত্তি', 'href' => '/topic/মেধাবৃত্তি', 'enabled' => true),
            array('name' => 'সব খবর', 'href' => '/topic/সব খবর', 'enabled' => true),
            array('name' => 'ফোকাস কক্সবাজার', 'href' => '/about', 'enabled' => true),
            array('name' => 'আমাদের টিম', 'href' => '/team', 'enabled' => true),
            array('name' => 'ক্যারিয়ার', 'href' => '/career', 'enabled' => true),
            array('name' => 'যোগাযোগ', 'href' => '/contact', 'enabled' => true),
        ),
    ),

    // --------------------------------------------------------------- footer
    'footer' => array(
        'editors' => array(
            array('name' => 'সম্পাদক ও প্রকাশক', 'value' => 'এইচএম ফরিদুল আলম শাহীন'),
        ),
        'importantLinks' => array(
            array('name' => 'আমাদের টিম', 'href' => '/team', 'enabled' => true),
            array('name' => 'ক্যারিয়ার', 'href' => '/career', 'enabled' => true),
            array('name' => 'গোপনীয়তা নীতি', 'href' => '/static-page/privacy', 'enabled' => true),
            array('name' => 'আমাদের সম্পর্কে', 'href' => '/about', 'enabled' => true),
            array('name' => 'যোগাযোগ', 'href' => '/contact', 'enabled' => true),
        ),
        'social' => array(
            array('name' => 'Facebook', 'href' => 'https://www.facebook.com/profile.php?id=61592006015417', 'icon' => 'facebook', 'enabled' => true),
        ),
    ),

    // -------------------------------------------------------------- contact
    'contact' => array(
        'address' => 'কক্সবাজার, বাংলাদেশ',
        'phone' => '',
        'email' => 'info@focuscoxsbazar.com',
        'careerEmail' => 'hr@focuscoxsbazar.com',
        'facebook' => 'https://www.facebook.com/profile.php?id=61592006015417',
    ),

    // --------------------------------------------------------------- videos
    'videos' => array(
        'channelUrl' => '',
        'items' => array(),
    ),

    // ------------------------------------------------------------------ ads
    'ads' => array(
        'banner' => array('enabled' => false, 'html' => '', 'image' => '', 'href' => ''),
        'homeInline' => array('enabled' => false, 'html' => '', 'image' => '', 'href' => ''),
        'articleSidebar' => array('enabled' => false, 'html' => '', 'image' => '', 'href' => ''),
        'sidebarBottom' => array('enabled' => false, 'html' => '', 'image' => '', 'href' => ''),
    ),

    // ----------------------------------------------------------------- about
    'about' => array(
        'heading' => 'আমাদের সম্পর্কে',
        'paragraphs' => "ফোকাস কক্সবাজার (focuscoxsbazar.com) একটি জনপ্রিয় বাংলা অনলাইন নিউজ পোর্টাল। নির্ভীক, অনুসন্ধানী, তথ্যনির্ভর ও স্বাধীন সাংবাদিকতার অঙ্গীকার নিয়ে যাত্রা শুরু করেছে এই অনলাইন সংবাদমাধ্যম।\n\nআধুনিক প্রযুক্তির সর্বোচ্চ ব্যবহার করে ১০ মে ২০২৬ থেকে focuscoxsbazar.com দেশ-বিদেশের সর্বশেষ ও তাৎক্ষণিক সংবাদ পাঠকদের কাছে পৌঁছে দেওয়ার কাজ করে যাচ্ছে।\n\nএই নিউজ পোর্টালে থাকছে সর্বশেষ ও ব্রেকিং নিউজ, দেশ-বিদেশ, রাজনীতি, অর্থনীতি, বিনোদন, লাইফস্টাইল, বিশেষ প্রতিবেদন, সংস্কৃতি, শিক্ষা, তথ্যপ্রযুক্তি, স্বাস্থ্য, খেলাধুলা, কলাম ও ফিচারসহ বিভিন্ন বিষয়ের সংবাদ ও তথ্য।\n\nদেশের উদ্যমী ও তরুণ সাংবাদিকদের সমন্বয়ে গড়ে উঠেছে focuscoxsbazar.com News-এর দক্ষ ও মেধাবী সংবাদকর্মী দল। বস্তুনিষ্ঠ ও তথ্যভিত্তিক সংবাদ পরিবেশনের মাধ্যমে পাঠকদের কাছে সত্য ও গুরুত্বপূর্ণ তথ্য দ্রুত পৌঁছে দেওয়াই আমাদের লক্ষ্য।\n\nদেশের সীমানা পেরিয়ে বিশ্বের বিভিন্ন প্রান্তে ছড়িয়ে থাকা বাংলা ভাষাভাষী মানুষের সঙ্গে একটি তথ্যের সেতুবন্ধন তৈরি এবং অনলাইন সাংবাদিকতায় নতুন মাত্রা যোগ করার প্রত্যয়ে এগিয়ে যাচ্ছে focuscoxsbazar.com।\n\nতথ্যনির্ভর সংবাদ ও বস্তুনিষ্ঠ সাংবাদিকতার নির্ভরযোগ্য ঠিকানা—focuscoxsbazar.com।",
        'tagline' => 'The Home of Meaningful News.',
    ),

    // ---------------------------------------------------------------- career
    'career' => array(
        'heroTitle' => 'ক্যারিয়ার',
        'heading' => 'সাফল্যের সহযাত্রী হতে চাইলে',
        'intro' => "কক্সবাজারের নির্ভরযোগ্য গণমাধ্যম The Focus Cox's Bazar। প্রতিশ্রুতিশীল, উদ্যমী ও সৃজনশীল তরুণরাই আমাদের শক্তি। সর্বোচ্চ পেশাদারিত্ব বজায় রেখে বস্তুনিষ্ঠ সংবাদ প্রকাশই আমাদের লক্ষ্য।\n\nসংবাদিকতায় ক্যারিয়ার গঠনে পরিশ্রম, মেধা ও সততার কোনো বিকল্প নেই। তেমনই একদল তরুণ সাংবাদিক নিয়ে The Focus Cox's Bazar কক্সবাজার ও দেশ-বিদেশের সংবাদ নিয়ে সাফল্যের সাথে এগিয়ে যাচ্ছে। চমৎকার কাজের পরিবেশ ও পেশাদারিত্ব বিবেচনায় কক্সবাজারের শীর্ষস্থানীয় অনলাইন গণমাধ্যমে পরিণত হয়েছে The Focus Cox's Bazar।\n\nপ্রতিভার বিকাশ সাধন ও চর্চার সুযোগ সৃষ্টির দায়িত্ব আমাদের। সিদ্ধান্ত আপনার। The Focus Cox's Bazar-এর সাফল্যের সঙ্গী হয়ে যারা অনেক দূর যেতে চান তারা যোগাযোগ করতে পারেন।",
        'openingsTitle' => 'বর্তমান নিয়োগ বিজ্ঞপ্তি',
        'emptyOpenings' => 'বর্তমানে কোনো পদ খালি নেই। ভবিষ্যতে নতুন সুযোগ এলে এখানে জানানো হবে।',
        'applyEmail' => '',
        'note' => '',
        'openings' => array(),
    ),

    // ------------------------------------------------------------------ team
    'team' => array(
        'groups' => array(
            array('title' => 'আমরা', 'subtitle' => '', 'members' => array(
                array('slug' => 'hm-faridul-alam-shahin', 'name' => 'এইচএম ফরিদুল আলম শাহীন', 'role' => 'সম্পাদক ও প্রকাশক', 'image' => '', 'bio' => ''),
                array('slug' => 'focus-coxs-bazar', 'name' => 'ফোকাস কক্সবাজার', 'role' => 'সংবাদ ও সম্পাদনা ডেস্ক', 'image' => '', 'bio' => ''),
            )),
            array('title' => 'সংবাদ কক্ষ', 'subtitle' => 'নিউজ ডেস্ক', 'members' => array(
                array('slug' => 'focus-desk', 'name' => 'ফোকাস ডেস্ক', 'role' => 'বার্তা ও অনলাইন', 'image' => '', 'bio' => ''),
                array('slug' => 'focus-reporter', 'name' => 'ফোকাস প্রতিবেদক', 'role' => 'প্রতিবেদন', 'image' => '', 'bio' => ''),
            )),
        ),
    ),
);

$inserted = 0;
$skipped = 0;

foreach ($defaults as $key => $value) {
    $exists = Database::one('SELECT skey FROM settings WHERE skey = ?', array($key));
    if ($exists && !$force) {
        $skipped++;
        continue;
    }
    Settings::set($key, $value);
    $inserted++;
}

echo "Seeded {$inserted} setting(s)" . ($skipped ? ", skipped {$skipped} existing" : '') . ".\n";

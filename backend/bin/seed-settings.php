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
            array('name' => 'রাজনীতি', 'slug' => 'রাজনীতি', 'href' => '/topic/রাজনীতি', 'subcategories' => array('হাইকোর্ট'), 'enabled' => true),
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

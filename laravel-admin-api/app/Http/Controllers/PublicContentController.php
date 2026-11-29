<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Read-only, unauthenticated endpoints for the public client-ui.
 * Reuses the admin JSON shapes, but only returns publishable records and
 * swaps admin-only file URLs for the public media/document routes.
 */
class PublicContentController extends Controller
{
    private function cms(): CmsContentController
    {
        return app(CmsContentController::class);
    }

    private function rows(string $method, array $params): array
    {
        return $this->cms()->{$method}(Request::create('/', 'GET', $params))->getData(true);
    }

    private function publicUrl(?string $url): string
    {
        return str_replace(['/api/media/', '/api/documents/'], ['/api/public/media/', '/api/public/documents/'], (string) $url);
    }

    public function options(): JsonResponse
    {
        return response()->json([
            'campuses'               => DB::table('campuses')->where('status', 'active')->orderBy('name')->get(['campus_id as id', 'name']),
            'newsCategories'         => DB::table('news_categories')->orderBy('name')->get(['category_id as id', 'name']),
            'announcementCategories' => DB::table('announcement_categories')->orderBy('name')->get(['category_id as id', 'name']),
            'eventCategories'        => DB::table('event_categories')->orderBy('name')->get(['category_id as id', 'name']),
        ]);
    }

    public function news(): JsonResponse
    {
        $rows = array_map(function (array $n): array {
            $n['image'] = $this->publicUrl($n['image'] ?? '');

            return $n;
        }, $this->rows('newsIndex', ['status' => 'published']));

        return response()->json($rows);
    }

    public function announcements(): JsonResponse
    {
        $today = today()->toDateString();
        $rows  = array_filter(
            $this->rows('announcementsIndex', ['status' => 'published']),
            fn(array $a): bool => ($a['publishedAt'] === '' || $a['publishedAt'] <= $today)
                && ($a['expiresAt'] === '' || $a['expiresAt'] >= $today)
        );
        $rows = array_map(function (array $a): array {
            if (! empty($a['attachment'])) {
                $a['attachment']['url'] = $this->publicUrl($a['attachment']['url'] ?? '');
            }

            return $a;
        }, array_values($rows));

        return response()->json($rows);
    }

    public function events(): JsonResponse
    {
        $rows = array_filter($this->rows('eventsIndex', []), fn(array $e): bool => $e['state'] === 'published');
        $rows = array_map(function (array $e): array {
            $e['banner'] = $this->publicUrl($e['banner'] ?? '');

            return $e;
        }, array_values($rows));

        return response()->json($rows);
    }
}

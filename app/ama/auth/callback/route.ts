import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    const code = request.nextUrl.searchParams.get('code');

    if (!code) {
        console.error('[AMA AUTH] Missing OAuth code');
        return NextResponse.redirect(
            new URL('/ama/login?error=missing_code', request.url)
        );
    }

    const response = NextResponse.redirect(
        new URL('/ama/dashboard', request.url)
    );

    response.headers.set('Cache-Control', 'no-store');

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(items) {
                    items.forEach(({ name, value, options }) => {
                        request.cookies.set(name, value);
                        response.cookies.set(name, value, options);
                    });
                }
            }
        }
    );

    const { data, error } =
        await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.session) {
        console.error(
            '[AMA AUTH] Exchange failed:',
            error?.code ?? 'missing_session'
        );

        return NextResponse.redirect(
            new URL('/ama/login?error=session', request.url)
        );
    }

    console.log('[AMA AUTH] SESSION CREATED');

    return response;
}
export interface ZomatoRestaurantSummary {
  resId?: string | number;
  name?: string;
  cuisineString?: string;
  locality?: string;
  city?: string;
  rating?: string;
  votes?: string;
  timing?: string;
  costForTwo?: string;
  phone?: string;
  address?: string;
  url?: string;
}

export interface ZomatoPageResult {
  ok: boolean;
  status: number;
  pageUrl: string;
  restaurant?: ZomatoRestaurantSummary;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  raw?: any;
  error?: string;
}

/**
 * Normalize a full Zomato URL or relative path into the `page_url` expected by `/webroutes/getPage`.
 */
export function extractZomatoPageUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.startsWith("/")
      ? `https://www.zomato.com${trimmed}`
      : `https://www.zomato.com/${trimmed}`;
    const parsed = new URL(withProtocol);
    return parsed.pathname || "/";
  } catch {
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  }
}

/**
 * Fetch restaurant page JSON from Zomato's `webroutes/getPage` endpoint.
 */
export async function fetchZomatoPage(
  zomatoUrlOrPath: string,
  options?: { cookie?: string; csrfToken?: string }
): Promise<ZomatoPageResult> {
  const pageUrl = extractZomatoPageUrl(zomatoUrlOrPath);
  if (!pageUrl || pageUrl === "/") {
    return { ok: false, status: 400, pageUrl, error: "Invalid Zomato URL or path" };
  }

  const endpoint = `https://www.zomato.com/webroutes/getPage?page_url=${encodeURIComponent(
    pageUrl
  )}&location=&isMobile=0`;

  const cookie = options?.cookie || process.env.ZOMATO_COOKIE || "";
  const csrfToken = options?.csrfToken || process.env.ZOMATO_CSRF_TOKEN || "";

  const headers: Record<string, string> = {
    accept: "*/*",
    "accept-language": "en-US,en;q=0.9",
    "cache-control": "no-cache",
    "content-type": "application/json",
    pragma: "no-cache",
    referer: `https://www.zomato.com${pageUrl}`,
    "user-agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36",
  };

  if (cookie) headers.cookie = cookie;
  if (csrfToken) headers["x-zomato-csrft"] = csrfToken;

  const res = await fetch(endpoint, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      pageUrl,
      error: `Zomato returned HTTP ${res.status}`,
    };
  }

  const text = await res.text();
  try {
    const json = JSON.parse(text);
    const basic = json?.page_data?.sections?.SECTION_BASIC_INFO;
    const contact = json?.page_data?.sections?.SECTION_RES_CONTACT;

    const restaurant: ZomatoRestaurantSummary | undefined = basic
      ? {
          resId: basic.res_id,
          name: basic.name,
          cuisineString: basic.cuisine_string,
          locality: basic.locality?.name,
          city: basic.locality?.cityName,
          rating: basic.rating?.aggregate_rating,
          votes: basic.rating?.votes,
          timing: basic.timing?.timing_desc,
          costForTwo: basic.cost_for_two,
          phone: contact?.phoneDetails?.phoneStr,
          address: contact?.address,
          url: `https://www.zomato.com${pageUrl}`,
        }
      : undefined;

    return {
      ok: true,
      status: res.status,
      pageUrl,
      restaurant,
      raw: json,
    };
  } catch {
    return {
      ok: false,
      status: res.status,
      pageUrl,
      error: "Zomato returned non-JSON response (likely blocked or challenged)",
    };
  }
}

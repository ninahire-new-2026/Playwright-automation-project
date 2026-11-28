const DEFAULT_TIMEOUT = 10_000;

function addParameters(target, searchParams) {
	for (const [key, value] of searchParams) {
		if (Object.prototype.hasOwnProperty.call(target, key)) {
			target[key] = Array.isArray(target[key])
				? [...target[key], value]
				: [target[key], value];
		} else {
			target[key] = value;
		}
	}
}

function parseGA4Request(request, order = 1) {
	const url = new URL(request.url());

	if (url.pathname !== '/g/collect') {
		return null;
	}

	const params = {};
	addParameters(params, url.searchParams);

	const body = request.postData();
	if (body) {
		addParameters(params, new URLSearchParams(body));
	}

	const measurementIds = Array.isArray(params.tid) ? params.tid : [params.tid];
	if (!measurementIds.some((id) => typeof id === 'string' && /^G-[A-Z0-9]+$/i.test(id))) {
		return null;
	}
	if (measurementIds.some((id) => typeof id === 'string' && /^AW-/i.test(id))) {
		return null;
	}

	return {
		order,
		method: request.method(),
		url: request.url(),
		eventName: typeof params.en === 'string' ? params.en : undefined,
		params,
		fields: {
			tid: params.tid,
			en: params.en,
			gcs: params.gcs,
			npa: params.npa,
			ep: {
				channel: params['ep.channel'],
				sub_channel_1: params['ep.sub_channel_1'],
			},
			dl: params.dl,
		},
	};
}

class AnalyticsHelper {
	constructor(page) {
		if (!page || typeof page.on !== 'function' || typeof page.off !== 'function') {
			throw new TypeError('AnalyticsHelper requires a Playwright Page.');
		}

		this.page = page;
		this.hits = [];
		this.nextHitIndex = 0;
		this.waiters = [];
		this.disposed = false;
		this.requestListener = (request) => this.recordRequest(request);
		this.page.on('request', this.requestListener);
	}

	recordRequest(request) {
		const hit = parseGA4Request(request, this.hits.length + 1);
		if (!hit) {
			return;
		}

		this.hits.push(hit);
		const waiterIndex = this.waiters.findIndex((waiter) => hit.order > waiter.afterOrder);
		if (waiterIndex !== -1) {
			const [waiter] = this.waiters.splice(waiterIndex, 1);
			clearTimeout(waiter.timer);
			if (waiter.advanceCursor) {
				this.nextHitIndex = Math.max(this.nextHitIndex, hit.order);
			}
			waiter.resolve(hit);
		}
	}

	getHits() {
		return [...this.hits];
	}

	waitForNextHit({ timeout = DEFAULT_TIMEOUT } = {}) {
		if (this.disposed) {
			return Promise.reject(new Error('Cannot wait for a GA4 hit after AnalyticsHelper has been disposed.'));
		}
		if (!Number.isFinite(timeout) || timeout <= 0) {
			return Promise.reject(new TypeError(`GA4 hit timeout must be a positive number; received ${timeout}.`));
		}

		if (this.nextHitIndex < this.hits.length) {
			const hit = this.hits[this.nextHitIndex];
			this.nextHitIndex += 1;
			return Promise.resolve(hit);
		}

		return this.createHitWaiter(this.hits.length, timeout, true);
	}

	waitForHitAfter(order, { timeout = DEFAULT_TIMEOUT } = {}) {
		if (this.disposed) {
			return Promise.reject(new Error('Cannot wait for a GA4 hit after AnalyticsHelper has been disposed.'));
		}
		if (!Number.isInteger(order) || order < 0) {
			return Promise.reject(new TypeError(`GA4 hit order checkpoint must be a non-negative integer; received ${order}.`));
		}
		if (!Number.isFinite(timeout) || timeout <= 0) {
			return Promise.reject(new TypeError(`GA4 hit timeout must be a positive number; received ${timeout}.`));
		}

		const hit = this.hits.find((item) => item.order > order);
		if (hit) {
			return Promise.resolve(hit);
		}

		return this.createHitWaiter(order, timeout, false);
	}

	createHitWaiter(afterOrder, timeout, advanceCursor) {
		return new Promise((resolve, reject) => {
			const waiter = { afterOrder, advanceCursor, resolve, reject, timer: undefined };
			waiter.timer = setTimeout(() => {
				this.waiters = this.waiters.filter((item) => item !== waiter);
				reject(new Error(this.createTimeoutMessage(timeout)));
			}, timeout);
			this.waiters.push(waiter);
		});
	}

	dispose() {
		if (this.disposed) {
			return;
		}

		this.page.off('request', this.requestListener);
		this.disposed = true;
		for (const waiter of this.waiters) {
			clearTimeout(waiter.timer);
			waiter.reject(new Error('AnalyticsHelper was disposed before the next GA4 hit arrived.'));
		}
		this.waiters = [];
	}

	createTimeoutMessage(timeout) {
		const recentHits = this.hits.slice(-5).map((hit) =>
			`#${hit.order} ${hit.eventName || 'unknown event'} (${hit.method} ${hit.url})`,
		);
		const recentSummary = recentHits.length > 0 ? recentHits.join('\n') : 'No GA4 hits have been captured.';
		let pageUrl = 'unknown';
		try {
			pageUrl = this.page.url();
		} catch {
			// Keep the timeout diagnostic useful even if the page has already closed.
		}

		return `Timed out after ${timeout}ms waiting for the next GA4 hit. ` +
			`Page: ${pageUrl}. Captured ${this.hits.length} hit(s). Recent hits:\n${recentSummary}`;
	}
}

module.exports = { AnalyticsHelper, parseGA4Request };

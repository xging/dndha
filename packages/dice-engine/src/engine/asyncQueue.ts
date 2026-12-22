export interface AsyncQueue {
	push<T>(task: () => Promise<T> | T): Promise<T>
}

/**
 * Runs async tasks one by one in the order they were pushed.
 * A failed task rejects only its own promise, the tasks after it still run.
 */
export const createAsyncQueue = (): AsyncQueue => {
	let last: Promise<unknown> = Promise.resolve()
	const push = <T,>(task: () => Promise<T> | T): Promise<T> => {
		const result = last.then(task)
		last = result.catch(() => undefined)
		return result
	}
	return { push }
}

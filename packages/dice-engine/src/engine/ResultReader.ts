/** Maps a die type (`d20`) to the values of its collider triangles, by triangle index. */
export type ColliderFaceMap = Record<string, Record<string, number>>

/**
 * Reads the value of the face that points up (or down for a d4 that is read from its bottom face).
 * The physics of the roll stays in the worker, this only knows which number a landed face means.
 */
export class ResultReader {
	readonly colliderFaceMap: ColliderFaceMap
	readonly d4FaceDown: boolean

	constructor(colliderFaceMap: ColliderFaceMap, d4FaceDown = true) {
		this.colliderFaceMap = colliderFaceMap
		this.d4FaceDown = d4FaceDown
	}

	/** The vertical direction the top face is read in: 1 for up, -1 for down. */
	directionFor(dieType: string): 1 | -1 {
		return dieType === 'd4' && this.d4FaceDown ? -1 : 1
	}

	faceValuesFor(dieType: string): Record<string, number> {
		const faceValues = this.colliderFaceMap[dieType]
		if (!faceValues) {
			throw new Error(`No colliderFaceMap data for ${dieType}`)
		}
		return faceValues
	}

	valueForFace(dieType: string, faceId: number | undefined): number {
		const value = this.faceValuesFor(dieType)[faceId as unknown as string]
		if (value === undefined) {
			throw new Error(`colliderFaceMap Error: No value found for ${dieType} mesh face ${faceId}`)
		}
		return value
	}
}

// a d100 is a pair of dice: tens (00-90) and ones (0-9 or 1-10, depending on the mesh). 00 and 0 is 100
export const combineD100 = (tens: number, ones: number): number => tens + ones || 100

/** A standalone d10 reads its 0 face as 10. A d100 pair keeps the 0, it is part of the result. */
export const normalizeStandaloneValue = (sides: number | string, value: number): number =>
	sides === 10 && value === 0 ? 10 : value

export interface RollGroupDie {
	value?: number
	[key: string]: any
}

export interface RollGroupSummary {
	value: number
	rollsArray: RollGroupDie[]
}

/** The public rolls of a group (internal ids removed) and their total, modifier included. */
export const summarizeRollGroup = (
	rolls: Record<string, RollGroupDie>,
	modifier?: number,
): RollGroupSummary => {
	const rollsArray = Object.values(rolls).map((roll) => {
		const publicRoll = { ...roll }
		delete publicRoll.collectionId
		delete publicRoll.id
		delete publicRoll.meshName
		return publicRoll
	})

	let value = rollsArray.reduce((total, roll) => {
		// some dice may still be rolling, then the value is undefined - hence the isNaN check
		const rollVal = isNaN(roll.value as any) ? 0 : (roll.value as number)
		return total + rollVal
	}, 0)
	// add the modifier
	value += modifier ? modifier : 0

	return { value, rollsArray }
}

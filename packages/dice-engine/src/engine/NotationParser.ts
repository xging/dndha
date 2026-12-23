import type { DiceNotationInput, ParsedRollNotation, RollNotationObject } from './types'

/** `2` becomes `2.1`, `2.1` becomes `2.2`: ids of added dice must not collide with existing ones. */
export const incrementRollId = (key: string | number): string => {
	const splitKey = key.toString().split('.')
	if (splitKey[1]) {
		splitKey[1] = (parseInt(splitKey[1]) + 1).toString()
	} else {
		splitKey[1] = '1'
	}
	return splitKey[0] + '.' + splitKey[1]
}

// parse text die notation such as 2d10+3 => {qty: 2, sides: 'd10', modifier: 3}
// taken from https://github.com/ChapelR/dice-notation
export const parseDiceNotation = (notation: string, diceAvailable: readonly string[] = []): ParsedRollNotation => {
	const diceNotation = /(\d+)([dD]{1}\d+)(.*)$/i
	const percentNotation = /(\d+)[dD](00|%)(.*)$/i
	const fudgeNotation = /(\d+)[dD](f+[ate]*)(.*)$/i
	const customNotation = /(\d+)[dD]([\d\w]+)([+-]{0,1}\d+)?/i
	const modifier = /([+-])(\d+)/
	const cleanNotation = notation.trim().replace(/\s+/g, '')
	const validNumber = (n: string | number, err: string): number => {
		const value = Number(n)
		if (Number.isNaN(value) || !Number.isInteger(value) || value < 1) {
			throw new Error(err)
		}
		return value
	}

	// match percentNotation before diceNotation
	const roll =
		cleanNotation.match(percentNotation) ||
		cleanNotation.match(diceNotation) ||
		cleanNotation.match(fudgeNotation) ||
		cleanNotation.match(customNotation)

	let mod = 0
	const msg = 'Invalid notation: ' + notation

	if (!roll || !roll.length || roll.length < 3) {
		throw new Error(msg)
	}
	if (roll[3] && modifier.test(roll[3])) {
		const modParts = roll[3].match(modifier)!
		let basicMod = validNumber(modParts[2], msg)
		if (modParts[1].trim() === '-') {
			basicMod *= -1
		}
		mod = basicMod
	}

	const returnObj: ParsedRollNotation = {
		qty: validNumber(roll[1], msg),
		modifier: mod,
		sides: roll[2],
	}

	if (cleanNotation.match(percentNotation)) {
		returnObj.sides = 'd100'
		returnObj.data = 'single'
	} else if (cleanNotation.match(fudgeNotation)) {
		returnObj.sides = 'fate' // force lowercase
	} else if (diceAvailable.includes(cleanNotation.match(customNotation)![2])) {
		returnObj.sides = roll[2] // dice type instead of number
	}

	return returnObj
}

export interface CreateNotationArrayOptions {
	/** There is already a die with this roll id (used to keep the ids of added dice unique). */
	hasRollId?: (rollId: string | number) => boolean
}

// accepts simple notations eg: 4d6
// accepts array of notations eg: ['4d6','2d10']
// accepts object {sides:int, qty:int}
// accepts array of objects eg: [{sides:int, qty:int, mods:[]}]
// the input objects are copied, because ids are added to them later, which would break the next roll with the same object
export const createNotationArray = (
	input: DiceNotationInput | DiceNotationInput[],
	diceAvailable: readonly string[] = [],
	options: CreateNotationArrayOptions = {},
): ParsedRollNotation[] => {
	const notation = (Array.isArray(input) ? input : [input]).map((roll) =>
		typeof roll === 'object' ? { ...roll } : roll,
	)
	const parsedNotation: ParsedRollNotation[] = []

	const verifyObject = (object: RollNotationObject): boolean => {
		if (!object.hasOwnProperty('qty')) {
			object.qty = 1
		}
		if (object.hasOwnProperty('sides')) {
			if (object.sides === '100') {
				object.sides = 100
				object.data = 'single'
			}
			return true
		}
		throw new Error('Roll notation is missing sides')
	}

	// rollIds become keys in the roll data, so they must be unique or they will overwrite another entry
	const verifyRollId = (object: RollNotationObject): void => {
		if (object.hasOwnProperty('rollId') && object.rollId !== undefined && options.hasRollId?.(object.rollId)) {
			object.rollId = incrementRollId(object.rollId)
		}
		if (!object.hasOwnProperty('modifier')) {
			object.modifier = 0
		}
	}

	notation.forEach((roll) => {
		if (typeof roll === 'string') {
			parsedNotation.push(parseDiceNotation(roll, diceAvailable))
		} else {
			const object = roll as RollNotationObject
			verifyRollId(object)
			verifyObject(object)
			parsedNotation.push(object as ParsedRollNotation)
		}
	})

	return parsedNotation
}

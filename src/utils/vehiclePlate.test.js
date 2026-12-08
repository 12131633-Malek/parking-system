import test from 'node:test'
import assert from 'node:assert/strict'
import { areVehiclePlatesEqual, getVehiclePlateError, normalizeVehiclePlate } from './vehiclePlate.js'

test('accepts private and legacy plate codes and normalizes input', () => {
  for (const letter of 'ABGHJKMNORSTYZ') {
    assert.equal(getVehiclePlateError(`${letter} 123456`), '')
  }
  assert.equal(normalizeVehiclePlate(' b ١٢٣٤٥٦ '), 'B 123456')
  assert.equal(normalizeVehiclePlate('b۱۲۳'), 'B123')
  assert.equal(getVehiclePlateError('b1234567'), '')
  assert.equal(getVehiclePlateError('B 1'), '')
})

test('rejects arbitrary text, missing parts, unsupported codes and invalid numbers', () => {
  for (const value of ['', 'hello', '123456', 'B', 'BB123', 'X123', 'B12345678', 'B 0', 'B000', 'B12!3', 'B 12 34']) {
    assert.ok(getVehiclePlateError(value), value)
  }
})

test('compares plates regardless of case, spacing and digit script', () => {
  assert.equal(areVehiclePlatesEqual('B 123456', 'B 123456'), true)
  assert.equal(areVehiclePlatesEqual('B 123456', ' b١٢٣٤٥٦ '), true)
  assert.equal(areVehiclePlatesEqual('b123456', 'B 123456'), true)
  assert.equal(areVehiclePlatesEqual('B 123456', 'B 123457'), false)
})

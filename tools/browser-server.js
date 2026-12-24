// Only the isolated browser test uses fixed draws. Exercise all seven
// minigames in two normal runs, including the real lobby and reel animation.
import { room } from '../server.js'
const social = [2, 2, 2, 0, 0, 0, 0] // Sleigh Mail, Snow Chorus, Team Bobsleigh, Snowmobile Rally
const action = [0, 0, 0, 0, 0, 0, 0] // Summit Showdown, Polar Quiz, Snowmobile Rally, Ski Jumping
const rolls = [...social, ...action]
room.randomInt = () => rolls.shift()

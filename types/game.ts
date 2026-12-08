import { DrawLine } from "@/lib/canvas"

export type DrawingEvent = 
 { 
    type: "DRAW"
    line: DrawLine
 } | {
    type: "CLEAR"
    line: null
 }

 export type GameResponse = {
   playing: boolean
   drawerId: number | null
   word: string | null
   winnerId: number | null
   winnerNickname: string | null
 }

 export type GameEvent = {
   type: "STARTED" | "FINISHED"
 }
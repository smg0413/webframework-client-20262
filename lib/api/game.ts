import { GameResponse } from "@/types/game"
import apiFetch from "./http"

export async function getGame( accessToken: string, roomId: number, signal?: AbortSignal ): Promise<GameResponse> {
    const response = await apiFetch(`/chat-rooms/${roomId}/game`, {
        accessToken, signal
    })
    return response.json()
}


export async function startGame( accessToken: string, roomId: number ): Promise<GameResponse> {
    const response = await apiFetch(`/chat-rooms/${roomId}/game/start` , {
        method: "POST",
        accessToken
    })

    return response.json()
}
import { ChatResponse, ChatRoomCreateRequest, ChatRoomCreateResponse, ChatRoomJoinRequest, ChatRoomResponse } from "@/types/chat";
import apiFetch from "./http";

export async function getChatMessages( accessToken: string, roomId: number, signal?: AbortSignal ): Promise<ChatResponse[]> {
    const response = await apiFetch(`/chat-rooms/${roomId}/messages`, {
        accessToken, signal
    })
    return response.json()
}


export async function getChatRooms( accessToken: string, signal?: AbortSignal ): Promise<ChatRoomResponse[]> {
    const response = await apiFetch("/chat-rooms", {
        accessToken, signal
    })
    return response.json()
}

export async function createChatRoom( accessToken: string, request: ChatRoomCreateRequest ): Promise<ChatRoomCreateResponse> {
    const response = await apiFetch("/chat-rooms", {
        method: "POST",
        accessToken,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(request)
    })

    return response.json()
}

export async function joinChatRoom( accessToken: string, roomId: number, request: ChatRoomJoinRequest): Promise<void> {
    
   const response = await apiFetch(`/chat-rooms/${roomId}/join`, {
        method: "POST",
        accessToken,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(request)
    })
}
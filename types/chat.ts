import { AvatarResponse } from "./user"

export type ChatResponse = {
    id : number
    roomId : number
    
    userAccountId: number
    nickname: string
    content: string
    sentAt: string
    avatar: AvatarResponse | null
}

export type ChatRoomResponse = {
    id: number
    name: string
    description: string
    memberCount: number
    likeCount: number
    hasPassword: boolean
    created: string
}

export type ChatRoomCreateRequest = {
    name: string
    description: string
    password: string | null
}

export type ChatRoomCreateResponse = {
    id: number
}

export type ChatRoomJoinRequest = {
    password: string | null
}
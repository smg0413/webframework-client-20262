"use client"

import { joinChatRoom } from "@/lib/api/chat-rooms"
import { ApiError } from "@/lib/api/http"
import { useAuthStore } from "@/providers/auth-store-providers"
import { ChatRoomResponse } from "@/types/chat"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog"
import { Label } from "../ui/label"
import { Input } from "../ui/input"
import { Button } from "../ui/button"

type Props = {
    room : ChatRoomResponse
    onJoined : (room : ChatRoomResponse) => void
}

export default function ChatRoomJoinDialog({ room, onJoined } : Props) {
    const accessToken = useAuthStore(state => state.accessToken)
    const queryClient = useQueryClient()

    const [ password, setPassword ] = useState("")
    const [ open, setOpen ] = useState(false)
    const passwordInputId = "join-password" + room.id

    const mutation = useMutation({
        mutationFn : () => {
            if (!accessToken) {
                throw new Error("로그인이 필요합니다.")
            }

            return joinChatRoom(accessToken, room.id, {
                password : room.hasPassword ? password : null
            })
        },
        onSuccess : () => {
            queryClient.invalidateQueries({
                queryKey : [ "chat-rooms" ]
            })

            onJoined(room)

            setOpen(false)
        }
    })

    const errorMessage = mutation.error instanceof ApiError && mutation.error.status === 403
        ? "비밀번호가 올바르지 않습니다." : mutation.error?.message


    return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
        if (mutation.isPending) {
            return
        }
        if (nextOpen) {
            setPassword("")
            mutation.reset()
        }

        setOpen(nextOpen)
    }}>
        <DialogContent>
            <form onSubmit={e => {
                e.preventDefault()

                if(mutation.isPending) {
                    return
                }
                mutation.mutate()
            }}>
                <DialogHeader>
                    <DialogTitle> {room.name} </DialogTitle>
                    <DialogDescription> 이 채팅방에 가입하시겠습니까? </DialogDescription>
                </DialogHeader>
                {
                    // 비밀번호 입력창
                    room.hasPassword && (
                        <div className="space-y-2">
                            <Label htmlFor="join-password"> 비밀번호 </Label>
                            <Input 
                                id= "join-password" type= "password"
                                value={password} onChange={e => setPassword(e.target.value)}
                                maxLength={64}
                                required
                                disabled={mutation.isPending}    
                            />
                        </div>
                    )
                }
                {errorMessage && (
                    <p className="text-sm text-red-600"> {errorMessage} </p>
                )}
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={()=> {
                        setOpen(false)
                    }} disabled={mutation.isPending}> 취소 </Button>
                    <Button type="submit" disabled={mutation.isPending}>
                        가입
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>

        <DialogTrigger render={<Button className="w-full" variant="outline"> 가입 </Button>}>
        </DialogTrigger>
    </Dialog>)
}
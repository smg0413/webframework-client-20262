import { AvatarResponse } from "@/types/user"
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar"
import { cn } from "cn"


type Props = {
    avatar: AvatarResponse | null
    nickname?: string
    classname?: string 
}

export default function AvatarProfile({ avatar, nickname, classname }: Props) {
   const fallback = nickname?.trim().slice(0,1) || "?"
   
    return (
        <div>
            <Avatar className={cn("size-20", classname)} style={{ backgroundColor: avatar?.bgColor ?? "#ffffff" }}>
                <AvatarImage src={avatar?.src} />
                <AvatarFallback>
                    { fallback }
                </AvatarFallback>
            </Avatar>
        </div>

    )

}
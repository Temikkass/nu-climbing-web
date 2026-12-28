import { Link } from 'react-router-dom'
import Button from '../Button/Button.jsx'
import MaterialIcon from '../MaterialIcon/MaterialIcon.jsx'
import Photo from '../Photo/Photo.jsx'
import styles from './LearningCard.module.css'
import defaultImage from '../../assets/default_image.jpg'

const MAX_MATERIALS = 3

function LearningCard({ to, image=defaultImage, title="Course Title", description="", materials=[] }) {
    const shown = materials.slice(0, MAX_MATERIALS)
    const hidden = materials.length - shown.length

    return (
        <div className={styles.card}>
            <Photo src={image} alt={title} sizes="(max-width: 720px) 100vw, 400px" />
            <div className={styles.content}>
                <h2>{title}</h2>
                <p className={styles.description}>{description}</p>
                <ul className={styles.materials}>
                    {shown.map(material => (
                        <li key={material.id}>
                            {/* New tab: the material (a Drive file, a video) is on another site. */}
                            <a href={material.url} target="_blank" rel="noreferrer">
                                <MaterialIcon type={material.type} />
                                <span>{material.title}</span>
                            </a>
                        </li>
                    ))}
                    {hidden > 0 && <li><Link to={to}>+{hidden} more</Link></li>}
                </ul>
                <div className={styles.action}>
                    <Button to={to} small>LEARN</Button>
                </div>
            </div>
        </div>
    );
}

export default LearningCard
